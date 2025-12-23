<?php

interface LMSKSeFManagerInterface
{
    /**
     * Wysyła fakturę do KSeF
     *
     * @param int $docid ID dokumentu (faktury)
     * @return array Wynik operacji ['success' => bool, 'refnumber' => string]
     */
    public function sendInvoice($docid);

    /**
     * Wysyła wiele faktur do KSeF (masowo)
     *
     * @param array $docids Tablica ID dokumentów
     * @return array Wynik operacji
     */
    public function sendInvoices(array $docids);

    /**
     * Pobiera status faktury z lokalnej bazy lub synchronizuje z API
     *
     * @param int $docid ID dokumentu
     * @return array Status ['status' => int, 'ksefnumber' => string|null]
     */
    public function getInvoiceStatus($docid);

    /**
     * Synchronizuje statusy wszystkich oczekujących faktur
     *
     * @return array Raport synchronizacji
     */
    public function syncInvoiceStatuses();

    /**
     * Pobiera UPO (Urzędowe Poświadczenie Odbioru)
     *
     * @param int $docid ID dokumentu
     * @return string|false Treść UPO (XML) lub false
     */
    public function downloadUPO($docid);

    /**
     * Generuje kod QR dla faktury KSeF
     *
     * @param int $docid ID dokumentu
     * @return string|false Dane obrazka QR (base64) lub false
     */
    public function generateQRCode($docid);

    /**
     * Pobiera token KSeF dla oddziału
     *
     * @param int $divisionid ID oddziału
     * @return string|null Token lub null
     */
    public function getKSeFToken($divisionid);
}
