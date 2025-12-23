<?php

use N1ebieski\KSEFClient\ClientBuilder;
use N1ebieski\KSEFClient\ValueObjects\Mode;
use N1ebieski\KSEFClient\Requests\Sessions\Online\Send\SendXmlRequest;

require_once 'LMSKSeFManagerInterface.php';
require_once __DIR__ . '/../KSEF/KSeFInvoiceMapper.php';

class LMSKSeFManager extends LMSManager implements LMSKSeFManagerInterface
{
    // Token testowy dostarczony przez użytkownika - do użycia w środowisku deweloperskim
    const TEST_TOKEN = '246a6cd4429743e9a1240a4dde1720b90e20e4ddb7334864997d379483bf468e';
    const TEST_NIP = '9999999999'; // NIP powiązany z tokenem testowym

    /**
     * @var KSeFInvoiceMapper
     */
    private $mapper;

    public function __construct($DB, $AUTH, $SYSLOG = null)
    {
        parent::__construct($DB, $AUTH, $SYSLOG);
        $this->mapper = new KSeFInvoiceMapper();
    }

    /**
     * Wysyła fakturę do KSeF
     */
    public function sendInvoice($docid)
    {
        $invoice = $this->getInvoiceData($docid);
        
        $token = $this->getKSeFToken($invoice['divisionid']);
        // Fallback do tokena testowego jeśli nie skonfigurowano w bazie, a jesteśmy na dev
        if (!$token && ConfigHelper::checkConfig('ksef.use_test_token', false)) {
             $token = self::TEST_TOKEN;
        }

        if (!$token) {
            throw new Exception(trans('KSeF token not configured for division'));
        }

        // Przygotuj klienta
        // TODO: Pobierz NIP z danych oddziału. Dla testów używam TEST_NIP jeśli token testowy.
        $nip = ($token === self::TEST_TOKEN) ? self::TEST_NIP : preg_replace('/[^0-9]/', '', $invoice['division_ten']);

        $client = (new ClientBuilder())
            ->withMode(Mode::Test) // TODO: ConfigHelper::getConfig('ksef.environment') == 'prod' ? Mode::Prod : Mode::Test
            ->withIdentifier($nip)
            ->withToken($token)
            ->build();

        // Generuj XML
        $xml = $this->mapper->getFA3XML($invoice);

        // Wyślij (inicjalizacja sesji i wysyłka)
        try {
            // 1. Init session
            $session = $client->sessions()->online()->open([
                 'formCode' => 'FA (3)',
            ])->object();
            
            $refNumber = $session->referenceNumber;
            
            // 2. Send invoice
            // Używamy SendXmlRequest
            $request = new SendXmlRequest(
                faktura: $xml,
                referenceNumber: $refNumber
            );
            
            $response = $client->sessions()->online()->send($request)->object();
            
            // 3. Close session
             $client->sessions()->online()->close([
                'referenceNumber' => $refNumber
            ]);

            // Zapisz do bazy
            $this->updateKSeFStatus($docid, $response->elementReferenceNumber, $refNumber, 1); // 1 = SENT

            return [
                'success' => true,
                'refnumber' => $refNumber,
                'elemrefnumber' => $response->elementReferenceNumber
            ];

        } catch (Exception $e) {
            // Logowanie błędu
             $this->updateKSeFStatus($docid, '', '', 3, $e->getMessage()); // 3 = ERROR
             throw $e;
        }
    }

    public function sendInvoices(array $docids)
    {
        // TODO: Implement batch sending
    }

    public function getInvoiceStatus($docid)
    {
        return $this->db->GetRow('SELECT * FROM ksefdocuments WHERE docid = ?', array($docid));
    }

    public function syncInvoiceStatuses()
    {
        $docs = $this->db->GetAll('SELECT docid, refnumber, divisionid FROM ksefdocuments WHERE status = ?', array(1)); // 1 = SENT
        $stats = ['checked' => 0, 'updated' => 0, 'errors' => 0];

        foreach ($docs as $doc) {
            $stats['checked']++;
            try {
                $token = $this->getKSeFToken($doc['divisionid']);
                // FIXME: Duplicate logic for client init
                // Ideally this should be a private method getClient($token)
                
                $invoice = $this->getInvoiceData($doc['docid']);
                $nip = ($token === self::TEST_TOKEN) ? self::TEST_NIP : preg_replace('/[^0-9]/', '', $invoice['division_ten']);

                $client = (new ClientBuilder())
                    ->withMode(Mode::Test)
                    ->withIdentifier($nip)
                    ->withToken($token)
                    ->build();

                // Status check
                // Note: This matches the n1ebieski library usage for checking session status
                // If refnumber is session reference number
                $status = $client->sessions()->status(['referenceNumber' => $doc['refnumber']])->object();
                
                // Map status
                // processingCode: 100 = Init, 200 = Valid, 300+ = Error
                $desc = isset($status->processingDescription) ? $status->processingDescription : '';
                $newStatus = 1; // Sent
                $ksefNumber = '';

                if ($status->processingCode == 200) {
                    $newStatus = 2; // Accepted
                    // Get KSeF Number from status response if available, or fetch invoice details
                    // Usually in status response for session
                    // $status->invoiceStatusList (array)
                    if (isset($status->invoiceStatusList) && count($status->invoiceStatusList) > 0) {
                        $ksefNumber = $status->invoiceStatusList[0]->ksefNumber;
                    }
                } elseif ($status->processingCode >= 400 || $status->processingCode == 310) { // Error
                    $newStatus = 3; // Error
                }

                if ($newStatus != 1) {
                    $this->db->Execute(
                        'UPDATE ksefdocuments SET status = ?, statusdescription = ?, ksefnumber = ? WHERE docid = ?',
                        array($newStatus, $desc, $ksefNumber, $doc['docid'])
                    );
                    $stats['updated']++;
                }

            } catch (Exception $e) {
                $stats['errors']++;
                // Log error
            }
        }
        return $stats;
    }

    public function downloadUPO($docid)
    {
        $doc = $this->db->GetRow('SELECT * FROM ksefdocuments WHERE docid = ?', array($docid));
        if (!$doc || !$doc['refnumber']) {
            throw new Exception("Document not ready for UPO");
        }

        // Get token
        $invoice = $this->getInvoiceData($docid);
        $token = $this->getKSeFToken($invoice['divisionid']);
        if (!$token) return false;

        $nip = ($token === self::TEST_TOKEN) ? self::TEST_NIP : preg_replace('/[^0-9]/', '', $invoice['division_ten']);

        $client = (new ClientBuilder())
            ->withMode(Mode::Test)
            ->withIdentifier($nip)
            ->withToken($token)
            ->build();

        // UPO is fetched 
        // $client->sessions()->upo(['referenceNumber' => $doc['refnumber']])
        // Note: Library method signature might differ, checking generic UPO fetch
        try {
             $upo = $client->sessions()->upo(['referenceNumber' => $doc['refnumber']])->body();
             return $upo;
        } catch (Exception $e) {
            throw $e;
        }
    }

    public function generateQRCode($docid)
    {
        // TODO: Implementacja
    }

    public function getKSeFToken($divisionid)
    {
        return $this->db->GetOne('SELECT token FROM ksefdivisions WHERE divisionid = ?', array($divisionid));
    }

    private function getInvoiceData($docid)
    {
        $financeManager = new LMSFinanceManager($this->db, $this->auth, $this->syslog);
        $invoice = $financeManager->GetInvoiceContent($docid);
        
        if (empty($invoice)) {
            throw new Exception("Invoice $docid not found");
        }
        
        // Dane oddziału (LMSFinanceManager może ich nie zwracać wprost, sprawdzamy)
        if (empty($invoice['division_ten'])) {
             $division = $this->db->GetRow('SELECT ten AS division_ten FROM divisions WHERE id = ?', array($invoice['divisionid']));
             $invoice['division_ten'] = $division['division_ten'];
        }
        
        return $invoice;
    }

    private function updateKSeFStatus($docid, $elemRef, $refNumber, $status, $desc = '')
    {
        // Check if exists
        $exists = $this->db->GetOne('SELECT 1 FROM ksefdocuments WHERE docid = ?', array($docid));
        
        if ($exists) {
            $this->db->Execute(
                'UPDATE ksefdocuments SET elemrefnumber = ?, refnumber = ?, status = ?, statusdescription = ? WHERE docid = ?',
                array($elemRef, $refNumber, $status, $desc, $docid)
            );
        } else {
            $this->db->Execute(
                'INSERT INTO ksefdocuments (docid, elemrefnumber, refnumber, status, statusdescription, hash) VALUES (?, ?, ?, ?, ?, ?)',
                array($docid, $elemRef, $refNumber, $status, $desc, '') // TODO: Hash calculation
            );
        }
    }
}
