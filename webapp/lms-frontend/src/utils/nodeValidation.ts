/**
 * Node validation utilities
 * Funkcje walidacji dla formularza dodawania węzła
 */

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Waliduje nazwę węzła
 */
export const validateNodeName = (name: string): ValidationResult => {
  const trimmed = name.trim();

  if (!trimmed) {
    return { isValid: false, error: 'Nazwa węzła jest wymagana' };
  }

  if (trimmed.length < 2) {
    return { isValid: false, error: 'Nazwa węzła musi mieć co najmniej 2 znaki' };
  }

  if (trimmed.length > 100) {
    return { isValid: false, error: 'Nazwa węzła nie może przekraczać 100 znaków' };
  }

  return { isValid: true };
};

/**
 * Waliduje pojedynczy oktet IP (0-255)
 */
const isValidOctet = (octet: string): boolean => {
  const num = parseInt(octet, 10);
  return !isNaN(num) && num >= 0 && num <= 255 && octet === num.toString();
};

/**
 * Waliduje adres IP
 */
export const validateIPAddress = (ip: string): ValidationResult => {
  const trimmed = ip.trim();

  if (!trimmed) {
    return { isValid: false, error: 'Adres IP jest wymagany' };
  }

  const ipPattern = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
  const match = trimmed.match(ipPattern);

  if (!match) {
    return { isValid: false, error: 'Nieprawidłowy format IP (np. 192.168.1.100)' };
  }

  const [, octet1, octet2, octet3, octet4] = match;

  if (!isValidOctet(octet1) || !isValidOctet(octet2) ||
      !isValidOctet(octet3) || !isValidOctet(octet4)) {
    return { isValid: false, error: 'Każdy oktet IP musi być w zakresie 0-255' };
  }

  return { isValid: true };
};

/**
 * Formatuje adres MAC do formatu AA:BB:CC:DD:EE:FF
 */
export const formatMACAddress = (mac: string): string => {
  // Usuń wszystkie znaki poza cyframi i literami A-F
  const cleaned = mac.replace(/[^a-fA-F0-9]/g, '').toUpperCase();

  // Formatuj do AA:BB:CC:DD:EE:FF
  let formatted = '';
  for (let i = 0; i < cleaned.length && i < 12; i++) {
    if (i > 0 && i % 2 === 0) {
      formatted += ':';
    }
    formatted += cleaned[i];
  }

  return formatted;
};

/**
 * Waliduje adres MAC
 */
export const validateMACAddress = (mac: string): ValidationResult => {
  const trimmed = mac.trim();

  if (!trimmed) {
    return { isValid: false, error: 'Adres MAC jest wymagany' };
  }

  // Usuń separatory (: lub -)
  const cleaned = trimmed.replace(/[:-]/g, '');

  // Sprawdź czy ma dokładnie 12 znaków hex
  if (cleaned.length !== 12) {
    return { isValid: false, error: 'Adres MAC musi mieć 12 znaków (AA:BB:CC:DD:EE:FF)' };
  }

  // Sprawdź czy są to tylko znaki hex
  if (!/^[0-9A-Fa-f]{12}$/.test(cleaned)) {
    return { isValid: false, error: 'Adres MAC może zawierać tylko cyfry 0-9 i litery A-F' };
  }

  // Sprawdź czy nie jest zerowy
  if (cleaned === '000000000000') {
    return { isValid: false, error: 'Adres MAC nie może być zerowy' };
  }

  return { isValid: true };
};

/**
 * Waliduje tablicę adresów MAC
 */
export const validateMACAddresses = (macs: string[]): ValidationResult => {
  const validMacs = macs.filter(mac => mac.trim().length > 0);

  if (validMacs.length === 0) {
    return { isValid: false, error: 'Wymagany jest co najmniej jeden adres MAC' };
  }

  // Waliduj każdy MAC
  for (let i = 0; i < validMacs.length; i++) {
    const result = validateMACAddress(validMacs[i]);
    if (!result.isValid) {
      return { isValid: false, error: `MAC ${i + 1}: ${result.error}` };
    }
  }

  // Sprawdź duplikaty
  const uniqueMacs = new Set(validMacs.map(mac => mac.replace(/[:-]/g, '').toUpperCase()));
  if (uniqueMacs.size !== validMacs.length) {
    return { isValid: false, error: 'Wykryto zduplikowane adresy MAC' };
  }

  return { isValid: true };
};

/**
 * Waliduje współrzędne GPS
 */
export const validateGPSCoordinates = (latitude?: number | null, longitude?: number | null): ValidationResult => {
  // GPS jest opcjonalne
  if (latitude === null || latitude === undefined || longitude === null || longitude === undefined) {
    return { isValid: true };
  }

  if (latitude < -90 || latitude > 90) {
    return { isValid: false, error: 'Szerokość geograficzna musi być w zakresie -90 do 90' };
  }

  if (longitude < -180 || longitude > 180) {
    return { isValid: false, error: 'Długość geograficzna musi być w zakresie -180 do 180' };
  }

  return { isValid: true };
};

/**
 * Waliduje typ urządzenia
 */
export const validateNodeType = (type: string): ValidationResult => {
  const validTypes = ['computer', 'router', 'switch', 'server', 'ap', 'other'];

  if (!type) {
    return { isValid: false, error: 'Typ urządzenia jest wymagany' };
  }

  if (!validTypes.includes(type)) {
    return { isValid: false, error: 'Nieprawidłowy typ urządzenia' };
  }

  return { isValid: true };
};

/**
 * Waliduje ID sieci
 */
export const validateNetworkId = (netid: number | null): ValidationResult => {
  if (!netid || netid <= 0) {
    return { isValid: false, error: 'Sieć jest wymagana' };
  }

  return { isValid: true };
};
