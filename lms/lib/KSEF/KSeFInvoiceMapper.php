<?php

/**
 * KSeFInvoiceMapper
 *
 * Mapuje dane faktury z LMS do formatu XML (FA(3)) wymaganego przez KSeF.
 */
class KSeFInvoiceMapper
{
    /**
     * Generuje XML faktury w formacie FA(3)
     *
     * @param array $invoice Dane faktury (z GetInvoiceContent)
     * @return string XML faktury
     */
    public function getFA3XML(array $invoice)
    {
        // TODO: Pełna implementacja generowania XML zgodnie ze schematem FA(3)
        // Na razie zwraca prosty XML testowy
        
        $xml = new SimpleXMLElement('<?xml version="1.0" encoding="UTF-8"?><Faktura xmlns="http://crd.gov.pl/wzor/2023/06/29/12648/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://crd.gov.pl/wzor/2023/06/29/12648/ schemat.xsd"></Faktura>');
        
        // Nagłówek
        $naglowek = $xml->addChild('Naglowek');
        $naglowek->addChild('KodFormularza', 'FA')->addAttribute('kodSystemowy', 'FA (3)');
        $naglowek->addChild('WariantFormularza', '3');
        $naglowek->addChild('DataWytworzeniaFa', date('Y-m-d\TH:i:s', $invoice['cdate']));
        
        return $xml->asXML();
    }
}
