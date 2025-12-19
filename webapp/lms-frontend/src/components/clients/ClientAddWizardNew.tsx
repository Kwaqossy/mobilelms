import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { Button, Input, CollapsibleSection, AddressForm, GusSearchInput } from '../ui';
import type { AddressData } from '../ui';
import { FaUser, FaBuilding, FaMapMarkerAlt, FaPhone, FaLock, FaInfoCircle, FaCheckCircle, FaArrowRight, FaClock } from 'react-icons/fa';

interface ContactData {
  type: number;
  contact: string;
  name: string;
}

interface ConsentData {
  [key: string]: number; // -1 = brak, 0 = brak zgody, 1 = zgoda
}

const DRAFT_STORAGE_KEY = 'client_add_draft';

type ApiError = {
  message?: string;
  details?: Record<string, string>;
};

const getApiErrorMessage = (error: unknown): string | null => {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    return typeof message === 'string' ? message : null;
  }
  return null;
};

const ClientAddWizardNew: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [gusDataLoaded, setGusDataLoaded] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({}); // Błędy w czasie rzeczywistym
  
  const [formData, setFormData] = useState({
    type: 0, // 0 = osoba, 1 = firma
    name: '',
    lastname: '',
    status: 3, // CSTATUS_CONNECTED
    origin: null as number | null,
    altname: '',
    extid: '',
    divisionid: null as number | null,
    flags: [] as number[],
    group: [] as number[],
    
    // Dokumenty tożsamości
    ict: 0,
    icn: '',
    icexpires: null as number | null,
    ssn: '',
    // Dla firm:
    taxid: '',
    regon: '',
    rbe: '',
    rbename: '',
    
    // Adresy
    addresses: [] as AddressData[],
    sameAsBilling: false,
    
    // Kontakty
    contacts: [] as ContactData[],
    
    // PIN i płatności
    pin: '',
    paytime: -1,
    paytype: null as number | null,
    cutoffstop: null as number | null,
    cutoffstopindefinitely: false,
    
    // Zgody
    consents: {} as ConsentData,
    
    // Informacje dodatkowe
    info: '',
    message: '',
    notes: '',
    documentmemo: ''
  });

  // Automatyczne zapisywanie draftu
  useEffect(() => {
    const draft = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (draft && step === 0) {
      try {
        const parsed = JSON.parse(draft);
        if (confirm('Znaleziono niezapisany formularz. Czy chcesz go wznowić?')) {
          setFormData(parsed.formData);
          setStep(parsed.step || 1);
          setGusDataLoaded(parsed.gusDataLoaded || false);
        } else {
          localStorage.removeItem(DRAFT_STORAGE_KEY);
        }
      } catch (e) {
        console.error('Błąd wczytywania draftu:', e);
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      }
    }
  }, []);

  useEffect(() => {
    if (step > 0) {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({
        formData,
        step,
        gusDataLoaded
      }));
    }
  }, [formData, step, gusDataLoaded]);

  // Walidacja w czasie rzeczywistym
  const validateField = (field: string, value: string): string | null => {
    switch (field) {
      case 'lastname':
        if (!value?.trim()) return 'Nazwisko/Nazwa firmy jest wymagane';
        return null;
      case 'name':
        if (formData.type === 0 && !value?.trim()) return 'Imię jest wymagane dla osoby prywatnej';
        return null;
      case 'ssn':
        if (value && value.length > 0 && value.length !== 11) return 'PESEL powinien mieć 11 cyfr';
        if (value && !/^\d{11}$/.test(value)) return 'PESEL powinien składać się tylko z cyfr';
        return null;
      case 'taxid':
        if (value && value.length > 0 && value.length !== 10) return 'NIP powinien mieć 10 cyfr';
        if (value && !/^\d{10}$/.test(value.replace(/-/g, ''))) return 'NIP powinien składać się tylko z cyfr';
        return null;
      case 'regon':
        if (value && value.length > 0 && (value.length !== 9 && value.length !== 14)) {
          return 'REGON powinien mieć 9 lub 14 cyfr';
        }
        return null;
      case 'contact':
        if (value) {
          const contactType = formData.contacts.find(c => c.contact === value)?.type;
          if (contactType === 8) { // Email
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) return 'Nieprawidłowy format email';
          } else if (contactType === 1 || contactType === 4) { // Telefon
            const phoneRegex = /^[\d\s\-+()]+$/;
            if (!phoneRegex.test(value)) return 'Nieprawidłowy format telefonu';
          }
        }
        return null;
      default:
        return null;
    }
  };

  // Walidacja kroku
  const validateStep = (stepNum: number): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (stepNum === 1) {
      if (!formData.lastname.trim()) {
        newErrors.lastname = 'Nazwisko/Nazwa firmy jest wymagane';
      }
      if (formData.type === 0 && !formData.name.trim()) {
        newErrors.name = 'Imię jest wymagane dla osoby prywatnej';
      }
    }
    
    if (stepNum === 2) {
      // Krok 2 jest opcjonalny - dokumenty i informacje dodatkowe
      // Walidacja tylko jeśli użytkownik coś wprowadził
      if (formData.ssn && formData.ssn.length !== 11) {
        newErrors.ssn = 'PESEL powinien mieć 11 cyfr';
      }
      if (formData.taxid && formData.taxid.replace(/-/g, '').length !== 10) {
        newErrors.taxid = 'NIP powinien mieć 10 cyfr';
      }
    }
    
    if (stepNum === 3) {
      const billingAddress = formData.addresses.find(a => a.location_address_type === 1);
      if (!billingAddress) {
        newErrors.billingAddress = 'Adres rozliczeniowy jest wymagany';
      } else {
        if (!billingAddress.location_zip?.trim()) {
          newErrors.billingZip = 'Kod pocztowy jest wymagany';
        }
        if (!billingAddress.location_city_name?.trim()) {
          newErrors.billingCity = 'Miasto jest wymagane';
        }
      }
    }
    
    if (stepNum === 5) {
      const hasPhone = formData.contacts.some(c => (c.type === 1 || c.type === 4) && c.contact.trim().length > 0);
      const hasEmail = formData.contacts.some(c => c.type === 8 && c.contact.trim().length > 0);
      
      if (!hasPhone && !hasEmail) {
        newErrors.contacts = 'Wymagany jest co najmniej telefon lub email';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(step)) {
      setStep(prev => Math.min(prev + 1, 6));
    }
  };

  const prevStep = () => {
    setStep(prev => Math.max(prev - 1, 0));
    setErrors({});
  };

  const skipStep = () => {
    // Pomijanie opcjonalnych kroków
    if (step === 2 || step === 4) {
      setStep(prev => prev + 1);
    }
  };

  // Obsługa GUS search
  interface GusAddress {
    location_street_name?: string;
    location_house?: string;
    location_flat?: string;
    location_zip?: string;
    location_city_name?: string;
    location_state_name?: string;
    location_postoffice?: string;
    location_longitude?: number | null;
    location_latitude?: number | null;
  }

  interface GusData {
    lastname?: string;
    name?: string;
    ten?: string;
    nip?: string;
    regon?: string;
    rbe?: string;
    rbename?: string;
    addresses?: GusAddress[];
    location_street_name?: string;
    address?: string;
    location_house?: string;
    location_flat?: string;
    location_zip?: string;
    location_city_name?: string;
    location_state_name?: string;
    location_postoffice?: string;
    location_longitude?: number | null;
    location_latitude?: number | null;
    city?: string;
    postal_code?: string;
  }

  const handleGusSuccess = (data: GusData | null) => {
    if (!data) return;
    
    console.log('[ClientAddWizardNew] GUS data received:', data);
    
    setFormData(prev => {
      const updated = {
        ...prev,
        lastname: data.lastname || data.name || prev.lastname,
        taxid: data.ten || data.nip || prev.taxid,
        regon: data.regon || prev.regon,
        rbe: data.rbe || prev.rbe,
        rbename: data.rbename || prev.rbename,
      };
      
      if (data.addresses && data.addresses.length > 0) {
        const gusAddress = data.addresses[0];
        updated.addresses = [{
          location_address_type: 1,
          location_country_id: 1,
          location_street_name: gusAddress.location_street_name || '',
          location_house: gusAddress.location_house || '',
          location_flat: gusAddress.location_flat || '',
          location_zip: gusAddress.location_zip || '',
          location_city_name: gusAddress.location_city_name || '',
          location_state_name: gusAddress.location_state_name || '',
          location_postoffice: gusAddress.location_postoffice || '',
          location_longitude: gusAddress.location_longitude || null,
          location_latitude: gusAddress.location_latitude || null,
        }];
      } else if (data.location_street_name || data.location_city_name || data.location_zip || data.address || data.city || data.postal_code) {
        updated.addresses = [{
          location_address_type: 1,
          location_country_id: 1,
          location_street_name: data.location_street_name || data.address || '',
          location_house: data.location_house || '',
          location_flat: data.location_flat || '',
          location_zip: data.location_zip || data.postal_code || '',
          location_city_name: data.location_city_name || data.city || '',
          location_state_name: data.location_state_name || '',
          location_postoffice: data.location_postoffice || '',
          location_longitude: data.location_longitude || null,
          location_latitude: data.location_latitude || null,
        }];
      }
      
      return updated;
    });
    
    setGusDataLoaded(true);
    
    setTimeout(() => {
      if (step === 1) {
        setStep(2);
      }
    }, 500);
  };

  const handleGusError = (error: string) => {
    alert(`Błąd wyszukiwania GUS: ${error}`);
  };

  const addAddress = (type: number) => {
    setFormData(prev => ({
      ...prev,
      addresses: [
        ...prev.addresses,
        {
          location_address_type: type,
          location_country_id: 1,
          location_street_name: '',
          location_house: '',
          location_flat: '',
          location_zip: '',
          location_city_name: '',
          location_state_name: '',
          location_postoffice: '',
          location_longitude: null,
          location_latitude: null
        }
      ]
    }));
  };

  const updateAddress = (index: number, address: AddressData) => {
    setFormData(prev => {
      const newAddresses = [...prev.addresses];
      newAddresses[index] = address;
      return { ...prev, addresses: newAddresses };
    });
  };

  const removeAddress = (index: number) => {
    setFormData(prev => ({
      ...prev,
      addresses: prev.addresses.filter((_, i) => i !== index)
    }));
  };

  const addContact = (type: number) => {
    setFormData(prev => ({
      ...prev,
      contacts: [...prev.contacts, { type, contact: '', name: '' }]
    }));
  };

  const updateContact = (index: number, contact: ContactData) => {
    setFormData(prev => {
      const newContacts = [...prev.contacts];
      newContacts[index] = contact;
      
      // Walidacja w czasie rzeczywistym
      const error = validateField('contact', contact.contact);
      if (error) {
        setFieldErrors(prev => ({ ...prev, [`contact_${index}`]: error }));
      } else {
        setFieldErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors[`contact_${index}`];
          return newErrors;
        });
      }
      
      return { ...prev, contacts: newContacts };
    });
  };

  const removeContact = (index: number) => {
    setFormData(prev => ({
      ...prev,
      contacts: prev.contacts.filter((_, i) => i !== index)
    }));
    setFieldErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[`contact_${index}`];
      return newErrors;
    });
  };

  const handleGetLocation = (addressIndex: number) => {
    if (!navigator.geolocation) {
      alert('Geolokalizacja niedostępna');
      return;
    }
    
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const { latitude, longitude } = pos.coords;
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
        const data = await res.json();
        
        if (data.address) {
          updateAddress(addressIndex, {
            ...formData.addresses[addressIndex],
            location_street_name: data.address.road || formData.addresses[addressIndex].location_street_name,
            location_house: data.address.house_number || formData.addresses[addressIndex].location_house,
            location_zip: data.address.postcode || formData.addresses[addressIndex].location_zip,
            location_city_name: data.address.city || data.address.town || data.address.village || formData.addresses[addressIndex].location_city_name,
            location_longitude: longitude,
            location_latitude: latitude
          });
        }
      } catch (e) {
        console.error(e);
        alert('Nie udało się pobrać adresu');
      }
    }, (err) => {
      console.error(err);
      alert('Błąd geolokalizacji');
    });
  };

  const handleSubmit = async () => {
    if (!validateStep(step)) {
      return;
    }

    setLoading(true);
    try {
      const submitData = {
        ...formData,
        addresses: formData.addresses.length > 0 
          ? formData.addresses 
          : [{
              location_address_type: 1,
              location_country_id: 1,
              location_street_name: '',
              location_house: '',
              location_flat: '',
              location_zip: '',
              location_city_name: '',
              location_state_name: ''
            }],
        contacts: formData.contacts.filter(c => c.contact.trim().length > 0)
      };

      const res = await api.createClient(submitData);
      
      // Usuń draft po pomyślnym zapisaniu
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      
      alert('Klient dodany pomyślnie!');
      navigate(`/clients/${res.id}`);
    } catch (err: unknown) {
      console.error(err);
      const errorMsg = getApiErrorMessage(err) || 'Błąd podczas dodawania klienta';
      const details = (err as ApiError).details;
      if (details) {
        setErrors(details);
        alert(`Błędy walidacji:\n${Object.values(details).join('\n')}`);
      } else {
        alert(errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  // Zoptymalizowana struktura kroków: 6 kroków zamiast 9
  // Krok 0: Wybór typu
  // Krok 1: Dane podstawowe / GUS (dla firm)
  // Krok 2: Dokumenty + Informacje dodatkowe (opcjonalne)
  // Krok 3: Adres rozliczeniowy (wymagany)
  // Krok 4: Adres korespondencyjny (opcjonalny)
  // Krok 5: Kontakty (wymagany)
  // Krok 6: PIN, płatności, zgody, informacje dodatkowe + Podsumowanie

  const totalSteps = 6;
  const progress = step > 0 ? ((step / totalSteps) * 100) : 0;
  
  const stepTitles = [
    'Wybór typu',
    formData.type === 1 ? 'Wyszukiwanie w GUS' : 'Dane podstawowe',
    'Dokumenty i informacje dodatkowe',
    'Adres rozliczeniowy',
    'Adres korespondencyjny',
    'Kontakty',
    'PIN, płatności i podsumowanie'
  ];

  const isOptionalStep = (stepNum: number): boolean => {
    return stepNum === 2 || stepNum === 4; // Krok 2 (dokumenty) i 4 (adres korespondencyjny) są opcjonalne
  };

  const estimatedTime = Math.ceil((totalSteps - step) * 0.5); // ~30 sekund na krok

  return (
    <div style={{ 
      padding: 'var(--spacing-4)',
      maxWidth: '600px',
      margin: '0 auto',
      paddingBottom: 'calc(var(--spacing-4) + env(safe-area-inset-bottom))'
    }}>
      {step > 0 && (
        <>
          <h2 style={{ 
            marginBottom: 'var(--spacing-4)',
            fontSize: 'var(--font-size-2xl)',
            fontWeight: 'var(--font-weight-bold)'
          }}>
            Nowy Klient
          </h2>

          {/* Progress bar */}
          <div style={{
            marginBottom: 'var(--spacing-2)',
            backgroundColor: 'var(--color-bg-secondary)',
            borderRadius: 'var(--radius-full)',
            height: '8px',
            overflow: 'hidden'
          }}>
            <div style={{
              width: `${progress}%`,
              height: '100%',
              backgroundColor: 'var(--color-primary)',
              transition: 'width 0.3s ease'
            }} />
          </div>

          <div style={{
            fontSize: 'var(--font-size-sm)',
            color: 'var(--color-text-secondary)',
            marginBottom: 'var(--spacing-4)',
            textAlign: 'center',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 'var(--spacing-2)'
          }}>
            <span>
              Krok {step} z {totalSteps}: {stepTitles[step] || stepTitles[step - 1]}
              {isOptionalStep(step) && <span style={{ color: 'var(--color-text-tertiary)', marginLeft: 'var(--spacing-1)' }}>(opcjonalne)</span>}
            </span>
            {step < totalSteps && (
              <span style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 'var(--spacing-1)',
                color: 'var(--color-text-tertiary)',
                fontSize: 'var(--font-size-xs)'
              }}>
                <FaClock /> ~{estimatedTime} min
              </span>
            )}
          </div>
        </>
      )}

      {/* Krok 0: Wybór typu klienta */}
      {step === 0 && (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '50vh',
          gap: 'var(--spacing-6)'
        }}>
          <div style={{ textAlign: 'center', marginBottom: 'var(--spacing-4)' }}>
            <h2 style={{
              fontSize: 'var(--font-size-2xl)',
              fontWeight: 'var(--font-weight-bold)',
              marginBottom: 'var(--spacing-2)',
              color: 'var(--color-text-primary)'
            }}>
              Dodaj nowego klienta
            </h2>
            <p style={{
              fontSize: 'var(--font-size-base)',
              color: 'var(--color-text-secondary)'
            }}>
              Wybierz typ klienta, który chcesz dodać
            </p>
            <p style={{
              fontSize: 'var(--font-size-sm)',
              color: 'var(--color-text-tertiary)',
              marginTop: 'var(--spacing-2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 'var(--spacing-1)'
            }}>
              <FaClock /> Szacowany czas: ~3 minuty
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 'var(--spacing-4)',
            width: '100%',
            maxWidth: '500px'
          }}>
            <button
              type="button"
              onClick={() => {
                setFormData(prev => ({ ...prev, type: 0 }));
                setStep(1);
              }}
              style={{
                padding: 'var(--spacing-6)',
                borderRadius: 'var(--radius-lg)',
                border: '2px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-primary)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 'var(--spacing-3)',
                textAlign: 'center'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-primary)';
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-border)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{
                fontSize: 'var(--font-size-4xl)',
                color: 'var(--color-primary)',
                marginBottom: 'var(--spacing-2)'
              }}>
                <FaUser />
              </div>
              <div style={{
                fontSize: 'var(--font-size-lg)',
                fontWeight: 'var(--font-weight-semibold)',
                color: 'var(--color-text-primary)'
              }}>
                Osoba prywatna
              </div>
              <div style={{
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-text-secondary)'
              }}>
                Dodaj osobę fizyczną
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setFormData(prev => ({ ...prev, type: 1 }));
                setStep(1);
              }}
              style={{
                padding: 'var(--spacing-6)',
                borderRadius: 'var(--radius-lg)',
                border: '2px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-primary)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 'var(--spacing-3)',
                textAlign: 'center'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-primary)';
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-border)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{
                fontSize: 'var(--font-size-4xl)',
                color: 'var(--color-primary)',
                marginBottom: 'var(--spacing-2)'
              }}>
                <FaBuilding />
              </div>
              <div style={{
                fontSize: 'var(--font-size-lg)',
                fontWeight: 'var(--font-weight-semibold)',
                color: 'var(--color-text-primary)'
              }}>
                Firma
              </div>
              <div style={{
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-text-secondary)'
              }}>
                Wyszukaj w bazie GUS
              </div>
            </button>
          </div>

          <Button
            variant="ghost"
            onClick={() => {
              localStorage.removeItem(DRAFT_STORAGE_KEY);
              navigate('/clients');
            }}
            style={{ marginTop: 'var(--spacing-4)' }}
          >
            Anuluj
          </Button>
        </div>
      )}

      {/* Krok 1: Dla firm - wyszukiwanie NIP, dla osób - podstawowe dane */}
      {step === 1 && (
        <div>
          {formData.type === 1 ? (
            // FIRMA - wyszukiwanie NIP
            <div>
              <div style={{
                textAlign: 'center',
                marginBottom: 'var(--spacing-6)'
              }}>
                <div style={{
                  fontSize: 'var(--font-size-4xl)',
                  color: 'var(--color-primary)',
                  marginBottom: 'var(--spacing-3)'
                }}>
                  <FaBuilding />
                </div>
                <h2 style={{
                  fontSize: 'var(--font-size-xl)',
                  fontWeight: 'var(--font-weight-bold)',
                  marginBottom: 'var(--spacing-2)',
                  color: 'var(--color-text-primary)'
                }}>
                  Wyszukaj firmę w bazie GUS
                </h2>
                <p style={{
                  fontSize: 'var(--font-size-base)',
                  color: 'var(--color-text-secondary)',
                  maxWidth: '400px',
                  margin: '0 auto'
                }}>
                  Wpisz NIP firmy, a my automatycznie wypełnimy dane z oficjalnej bazy GUS
                </p>
              </div>

              <GusSearchInput
                type="ten"
                value={formData.taxid}
                onChange={(value) => {
                  setFormData(prev => ({ ...prev, taxid: value }));
                  const error = validateField('taxid', value);
                  if (error) {
                    setFieldErrors(prev => ({ ...prev, taxid: error }));
                  } else {
                    setFieldErrors(prev => {
                      const newErrors = { ...prev };
                      delete newErrors.taxid;
                      return newErrors;
                    });
                  }
                }}
                onSuccess={handleGusSuccess}
                onError={handleGusError}
                label="Numer NIP"
                placeholder="1234567890"
                required
                autoSearch={true}
              />
              {fieldErrors.taxid && (
                <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--spacing-1)' }}>
                  {fieldErrors.taxid}
                </div>
              )}

              {gusDataLoaded && formData.lastname && (
                <div style={{
                  marginTop: 'var(--spacing-4)',
                  padding: 'var(--spacing-4)',
                  backgroundColor: 'rgba(34, 197, 94, 0.1)',
                  border: '1px solid var(--color-success)',
                  borderRadius: 'var(--radius-lg)',
                  animation: 'slideDown 0.3s ease-out'
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--spacing-2)',
                    marginBottom: 'var(--spacing-3)',
                    color: 'var(--color-success)',
                    fontWeight: 'var(--font-weight-semibold)'
                  }}>
                    <FaCheckCircle />
                    <span>Firma znaleziona!</span>
                  </div>
                  <div style={{
                    display: 'grid',
                    gap: 'var(--spacing-2)',
                    fontSize: 'var(--font-size-sm)'
                  }}>
                    <div><strong>Nazwa:</strong> {formData.lastname}</div>
                    {formData.taxid && <div><strong>NIP:</strong> {formData.taxid}</div>}
                    {formData.regon && <div><strong>REGON:</strong> {formData.regon}</div>}
                    {formData.addresses.length > 0 && formData.addresses[0].location_city_name && (
                      <div><strong>Adres:</strong> {formData.addresses[0].location_city_name}</div>
                    )}
                  </div>
                  <div style={{
                    marginTop: 'var(--spacing-3)',
                    paddingTop: 'var(--spacing-3)',
                    borderTop: '1px solid rgba(34, 197, 94, 0.2)'
                  }}>
                    <Button
                      variant="primary"
                      onClick={nextStep}
                      block
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 'var(--spacing-2)'
                      }}
                    >
                      <span>Kontynuuj</span>
                      <FaArrowRight />
                    </Button>
                  </div>
                </div>
              )}

              {!gusDataLoaded && (
                <div style={{
                  marginTop: 'var(--spacing-4)',
                  textAlign: 'center'
                }}>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setStep(2);
                    }}
                    style={{
                      fontSize: 'var(--font-size-sm)',
                      color: 'var(--color-text-secondary)'
                    }}
                  >
                    Wprowadź dane ręcznie
                  </Button>
                </div>
              )}

              <div style={{ display: 'flex', gap: 'var(--spacing-3)', marginTop: 'var(--spacing-4)' }}>
                <Button variant="secondary" onClick={() => setStep(0)} block>
                  Wstecz
                </Button>
              </div>
            </div>
          ) : (
            // OSOBA PRYWATNA - podstawowe dane
            <div>
              <div style={{ marginBottom: 'var(--spacing-4)' }}>
                <label style={{
                  display: 'block',
                  marginBottom: 'var(--spacing-1)',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 'var(--font-weight-medium)'
                }}>
                  Imię *
                </label>
                <Input
                  type="text"
                  value={formData.name}
                  onChange={(e) => {
                    const value = e.target.value;
                    setFormData(prev => ({ ...prev, name: value }));
                    const error = validateField('name', value);
                    if (error) {
                      setFieldErrors(prev => ({ ...prev, name: error }));
                    } else {
                      setFieldErrors(prev => {
                        const newErrors = { ...prev };
                        delete newErrors.name;
                        return newErrors;
                      });
                    }
                  }}
                  onBlur={(e) => {
                    const error = validateField('name', e.target.value);
                    if (error) {
                      setFieldErrors(prev => ({ ...prev, name: error }));
                    }
                  }}
                  placeholder="Jan"
                  required
                  inputMode="text"
                  autoComplete="given-name"
                />
                {fieldErrors.name && (
                  <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--spacing-1)' }}>
                    {fieldErrors.name}
                  </div>
                )}
                {errors.name && (
                  <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--spacing-1)' }}>
                    {errors.name}
                  </div>
                )}
              </div>

              <div style={{ marginBottom: 'var(--spacing-4)' }}>
                <label style={{
                  display: 'block',
                  marginBottom: 'var(--spacing-1)',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 'var(--font-weight-medium)'
                }}>
                  Nazwisko *
                </label>
                <Input
                  type="text"
                  value={formData.lastname}
                  onChange={(e) => {
                    const value = e.target.value;
                    setFormData(prev => ({ ...prev, lastname: value }));
                    const error = validateField('lastname', value);
                    if (error) {
                      setFieldErrors(prev => ({ ...prev, lastname: error }));
                    } else {
                      setFieldErrors(prev => {
                        const newErrors = { ...prev };
                        delete newErrors.lastname;
                        return newErrors;
                      });
                    }
                  }}
                  onBlur={(e) => {
                    const error = validateField('lastname', e.target.value);
                    if (error) {
                      setFieldErrors(prev => ({ ...prev, lastname: error }));
                    }
                  }}
                  placeholder="Kowalski"
                  required
                  inputMode="text"
                  autoComplete="family-name"
                />
                {fieldErrors.lastname && (
                  <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--spacing-1)' }}>
                    {fieldErrors.lastname}
                  </div>
                )}
                {errors.lastname && (
                  <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--spacing-1)' }}>
                    {errors.lastname}
                  </div>
                )}
              </div>

              <CollapsibleSection title="Więcej opcji" icon={<FaInfoCircle />}>
                <div style={{ display: 'grid', gap: 'var(--spacing-3)' }}>
                  <div>
                    <label style={{
                      display: 'block',
                      marginBottom: 'var(--spacing-1)',
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 'var(--font-weight-medium)'
                    }}>
                      Nazwa alternatywna
                    </label>
                    <Input
                      type="text"
                      value={formData.altname}
                      onChange={(e) => setFormData(prev => ({ ...prev, altname: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label style={{
                      display: 'block',
                      marginBottom: 'var(--spacing-1)',
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 'var(--font-weight-medium)'
                    }}>
                      Identyfikator zewnętrzny
                    </label>
                    <Input
                      type="text"
                      value={formData.extid}
                      onChange={(e) => setFormData(prev => ({ ...prev, extid: e.target.value }))}
                    />
                  </div>
                </div>
              </CollapsibleSection>

              <div style={{ display: 'flex', gap: 'var(--spacing-3)', marginTop: 'var(--spacing-4)' }}>
                <Button variant="secondary" onClick={() => setStep(0)} block>
                  Wstecz
                </Button>
                <Button variant="primary" onClick={nextStep} block>
                  Dalej
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Krok 2: Dokumenty tożsamości + Informacje dodatkowe (OPCJONALNE) */}
      {step === 2 && (
        <div>
          {formData.type === 0 ? (
            // Osoba prywatna - dokumenty
            <div style={{ display: 'grid', gap: 'var(--spacing-4)' }}>
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: 'var(--spacing-1)',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 'var(--font-weight-medium)'
                }}>
                  PESEL
                </label>
                <Input
                  type="text"
                  value={formData.ssn}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '');
                    setFormData(prev => ({ ...prev, ssn: value }));
                    const error = validateField('ssn', value);
                    if (error) {
                      setFieldErrors(prev => ({ ...prev, ssn: error }));
                    } else {
                      setFieldErrors(prev => {
                        const newErrors = { ...prev };
                        delete newErrors.ssn;
                        return newErrors;
                      });
                    }
                  }}
                  onBlur={(e) => {
                    const error = validateField('ssn', e.target.value);
                    if (error) {
                      setFieldErrors(prev => ({ ...prev, ssn: error }));
                    }
                  }}
                  placeholder="12345678901"
                  inputMode="numeric"
                  maxLength={11}
                />
                {fieldErrors.ssn && (
                  <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--spacing-1)' }}>
                    {fieldErrors.ssn}
                  </div>
                )}
              </div>
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: 'var(--spacing-1)',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 'var(--font-weight-medium)'
                }}>
                  Typ dokumentu
                </label>
                <select
                  value={formData.ict}
                  onChange={(e) => setFormData(prev => ({ ...prev, ict: Number(e.target.value) }))}
                  style={{
                    width: '100%',
                    padding: 'var(--spacing-2)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    fontSize: 'var(--font-size-base)'
                  }}
                >
                  <option value={0}>Brak</option>
                  <option value={1}>Dowód osobisty</option>
                  <option value={2}>Paszport</option>
                  <option value={3}>Prawo jazdy</option>
                </select>
              </div>
              {formData.ict > 0 && (
                <>
                  <div>
                    <label style={{
                      display: 'block',
                      marginBottom: 'var(--spacing-1)',
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 'var(--font-weight-medium)'
                    }}>
                      Numer dokumentu
                    </label>
                    <Input
                      type="text"
                      value={formData.icn}
                      onChange={(e) => setFormData(prev => ({ ...prev, icn: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label style={{
                      display: 'block',
                      marginBottom: 'var(--spacing-1)',
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 'var(--font-weight-medium)'
                    }}>
                      Data ważności
                    </label>
                    <Input
                      type="date"
                      value={formData.icexpires ? new Date(formData.icexpires * 1000).toISOString().split('T')[0] : ''}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        icexpires: e.target.value ? Math.floor(new Date(e.target.value).getTime() / 1000) : null 
                      }))}
                    />
                  </div>
                </>
              )}
            </div>
          ) : (
            // Firma - dane firmy (jeśli nie z GUS) lub edycja
            <div style={{ display: 'grid', gap: 'var(--spacing-4)' }}>
              {gusDataLoaded ? (
                <div style={{
                  padding: 'var(--spacing-4)',
                  backgroundColor: 'var(--color-bg-secondary)',
                  borderRadius: 'var(--radius-lg)',
                  marginBottom: 'var(--spacing-4)'
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--spacing-2)',
                    marginBottom: 'var(--spacing-3)',
                    color: 'var(--color-success)',
                    fontWeight: 'var(--font-weight-semibold)'
                  }}>
                    <FaCheckCircle />
                    <span>Dane z bazy GUS</span>
                  </div>
                  
                  <div style={{ display: 'grid', gap: 'var(--spacing-3)' }}>
                    <div>
                      <label style={{
                        display: 'block',
                        marginBottom: 'var(--spacing-1)',
                        fontSize: 'var(--font-size-sm)',
                        fontWeight: 'var(--font-weight-medium)'
                      }}>
                        Nazwa firmy *
                      </label>
                      <Input
                        type="text"
                        value={formData.lastname}
                        onChange={(e) => setFormData(prev => ({ ...prev, lastname: e.target.value }))}
                        placeholder="Nazwa firmy"
                        required
                      />
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-3)' }}>
                      <div>
                        <label style={{
                          display: 'block',
                          marginBottom: 'var(--spacing-1)',
                          fontSize: 'var(--font-size-sm)',
                          fontWeight: 'var(--font-weight-medium)'
                        }}>
                          NIP
                        </label>
                        <Input
                          type="text"
                          value={formData.taxid}
                          onChange={(e) => setFormData(prev => ({ ...prev, taxid: e.target.value }))}
                          placeholder="1234567890"
                          disabled
                        />
                      </div>
                      <div>
                        <label style={{
                          display: 'block',
                          marginBottom: 'var(--spacing-1)',
                          fontSize: 'var(--font-size-sm)',
                          fontWeight: 'var(--font-weight-medium)'
                        }}>
                          REGON
                        </label>
                        <Input
                          type="text"
                          value={formData.regon}
                          onChange={(e) => setFormData(prev => ({ ...prev, regon: e.target.value }))}
                          placeholder="123456789"
                          disabled
                        />
                      </div>
                    </div>
                    
                    {formData.rbe && (
                      <div>
                        <label style={{
                          display: 'block',
                          marginBottom: 'var(--spacing-1)',
                          fontSize: 'var(--font-size-sm)',
                          fontWeight: 'var(--font-weight-medium)'
                        }}>
                          Numer w rejestrze
                        </label>
                        <Input
                          type="text"
                          value={formData.rbe}
                          onChange={(e) => setFormData(prev => ({ ...prev, rbe: e.target.value }))}
                          placeholder="KRS 123456"
                        />
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 'var(--spacing-4)' }}>
                  <div>
                    <label style={{
                      display: 'block',
                      marginBottom: 'var(--spacing-1)',
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 'var(--font-weight-medium)'
                    }}>
                      Nazwa firmy *
                    </label>
                    <Input
                      type="text"
                      value={formData.lastname}
                      onChange={(e) => setFormData(prev => ({ ...prev, lastname: e.target.value }))}
                      placeholder="Nazwa firmy sp. z o.o."
                      required
                    />
                  </div>
                  
                  <GusSearchInput
                    type="ten"
                    value={formData.taxid}
                    onChange={(value) => {
                      setFormData(prev => ({ ...prev, taxid: value }));
                      const error = validateField('taxid', value);
                      if (error) {
                        setFieldErrors(prev => ({ ...prev, taxid: error }));
                      } else {
                        setFieldErrors(prev => {
                          const newErrors = { ...prev };
                          delete newErrors.taxid;
                          return newErrors;
                        });
                      }
                    }}
                    onSuccess={handleGusSuccess}
                    onError={handleGusError}
                    label="NIP"
                    placeholder="1234567890"
                    autoSearch={true}
                  />
                  {fieldErrors.taxid && (
                    <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--spacing-1)' }}>
                      {fieldErrors.taxid}
                    </div>
                  )}
                  
                  <GusSearchInput
                    type="regon"
                    value={formData.regon}
                    onChange={(value) => {
                      setFormData(prev => ({ ...prev, regon: value }));
                      const error = validateField('regon', value);
                      if (error) {
                        setFieldErrors(prev => ({ ...prev, regon: error }));
                      } else {
                        setFieldErrors(prev => {
                          const newErrors = { ...prev };
                          delete newErrors.regon;
                          return newErrors;
                        });
                      }
                    }}
                    onSuccess={handleGusSuccess}
                    onError={handleGusError}
                    label="REGON"
                    placeholder="123456789"
                  />
                  {fieldErrors.regon && (
                    <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--spacing-1)' }}>
                      {fieldErrors.regon}
                    </div>
                  )}
                  
                  <div>
                    <label style={{
                      display: 'block',
                      marginBottom: 'var(--spacing-1)',
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 'var(--font-weight-medium)'
                    }}>
                      Numer w rejestrze (KRS/CEIDG)
                    </label>
                    <Input
                      type="text"
                      value={formData.rbe}
                      onChange={(e) => setFormData(prev => ({ ...prev, rbe: e.target.value }))}
                      placeholder="KRS 123456"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Informacje dodatkowe w tym samym kroku */}
          <CollapsibleSection title="Informacje dodatkowe" icon={<FaInfoCircle />} defaultOpen={false}>
            <div style={{ display: 'grid', gap: 'var(--spacing-3)' }}>
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: 'var(--spacing-1)',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 'var(--font-weight-medium)'
                }}>
                  Informacje
                </label>
                <textarea
                  value={formData.info}
                  onChange={(e) => setFormData(prev => ({ ...prev, info: e.target.value }))}
                  rows={3}
                  style={{
                    width: '100%',
                    padding: 'var(--spacing-2)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    fontSize: 'var(--font-size-base)',
                    fontFamily: 'inherit'
                  }}
                />
              </div>
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: 'var(--spacing-1)',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 'var(--font-weight-medium)'
                }}>
                  Uwagi
                </label>
                <textarea
                  value={formData.message}
                  onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                  rows={3}
                  style={{
                    width: '100%',
                    padding: 'var(--spacing-2)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    fontSize: 'var(--font-size-base)',
                    fontFamily: 'inherit'
                  }}
                />
              </div>
            </div>
          </CollapsibleSection>

          <div style={{ display: 'flex', gap: 'var(--spacing-3)', marginTop: 'var(--spacing-4)' }}>
            <Button variant="secondary" onClick={prevStep} block>
              Wstecz
            </Button>
            <Button variant="ghost" onClick={skipStep} block>
              Pomiń (opcjonalne)
            </Button>
            <Button variant="primary" onClick={nextStep} block>
              Dalej
            </Button>
          </div>
        </div>
      )}

      {/* Krok 3: Adres rozliczeniowy */}
      {step === 3 && (
        <div>
          {formData.addresses.findIndex(a => a.location_address_type === 1) === -1 && (
            <Button
              variant="secondary"
              onClick={() => addAddress(1)}
              style={{ marginBottom: 'var(--spacing-4)', width: '100%' }}
            >
              <span style={{ marginRight: 'var(--spacing-2)' }}><FaMapMarkerAlt /></span>
              Dodaj adres rozliczeniowy
            </Button>
          )}
          
          {formData.addresses.map((address, index) => {
            if (address.location_address_type !== 1) return null;
            return (
              <AddressForm
                key={index}
                address={address}
                addressType={1}
                onChange={(addr) => updateAddress(index, addr)}
                onGetLocation={() => handleGetLocation(index)}
                showRemove={formData.addresses.length > 1}
                onRemove={() => removeAddress(index)}
              />
            );
          })}

          {errors.billingAddress && (
            <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', marginBottom: 'var(--spacing-2)' }}>
              {errors.billingAddress}
            </div>
          )}

          <div style={{ display: 'flex', gap: 'var(--spacing-3)', marginTop: 'var(--spacing-4)' }}>
            <Button variant="secondary" onClick={prevStep} block>
              Wstecz
            </Button>
            <Button variant="primary" onClick={nextStep} block>
              Dalej
            </Button>
          </div>
        </div>
      )}

      {/* Krok 4: Adres korespondencyjny (OPCJONALNY) */}
      {step === 4 && (
        <div>
          <div style={{ marginBottom: 'var(--spacing-4)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={formData.sameAsBilling}
                onChange={(e) => {
                  setFormData(prev => {
                    if (e.target.checked) {
                      const billing = prev.addresses.find(a => a.location_address_type === 1);
                      if (billing) {
                        const postal = { ...billing, location_address_type: 0 };
                        const existingPostalIndex = prev.addresses.findIndex(a => a.location_address_type === 0);
                        if (existingPostalIndex >= 0) {
                          const newAddresses = [...prev.addresses];
                          newAddresses[existingPostalIndex] = postal;
                          return { ...prev, addresses: newAddresses, sameAsBilling: true };
                        } else {
                          return { ...prev, addresses: [...prev.addresses, postal], sameAsBilling: true };
                        }
                      }
                    }
                    return { ...prev, sameAsBilling: false };
                  });
                }}
                style={{ width: '20px', height: '20px' }}
              />
              <span>Tak samo jak adres rozliczeniowy</span>
            </label>
          </div>

          {!formData.sameAsBilling && (
            <>
              {formData.addresses.findIndex(a => a.location_address_type === 0) === -1 && (
                <Button
                  variant="secondary"
                  onClick={() => addAddress(0)}
                  style={{ marginBottom: 'var(--spacing-4)', width: '100%' }}
                >
                  <span style={{ marginRight: 'var(--spacing-2)' }}><FaMapMarkerAlt /></span>
                  Dodaj adres korespondencyjny
                </Button>
              )}

              {formData.addresses.map((address, index) => {
                if (address.location_address_type !== 0) return null;
                return (
                  <AddressForm
                    key={index}
                    address={address}
                    addressType={0}
                    onChange={(addr) => updateAddress(index, addr)}
                    onGetLocation={() => handleGetLocation(index)}
                    showRemove={true}
                    onRemove={() => removeAddress(index)}
                  />
                );
              })}
            </>
          )}

          <div style={{ display: 'flex', gap: 'var(--spacing-3)', marginTop: 'var(--spacing-4)' }}>
            <Button variant="secondary" onClick={prevStep} block>
              Wstecz
            </Button>
            <Button variant="ghost" onClick={skipStep} block>
              Pomiń (opcjonalne)
            </Button>
            <Button variant="primary" onClick={nextStep} block>
              Dalej
            </Button>
          </div>
        </div>
      )}

      {/* Krok 5: Kontakty */}
      {step === 5 && (
        <div>
          {formData.contacts.length === 0 && (
            <div style={{ marginBottom: 'var(--spacing-4)' }}>
              <Button
                variant="secondary"
                onClick={() => addContact(1)} // CONTACT_MOBILE
                style={{ marginBottom: 'var(--spacing-2)', width: '100%' }}
              >
                <span style={{ marginRight: 'var(--spacing-2)' }}><FaPhone /></span>
                Dodaj telefon komórkowy
              </Button>
              <Button
                variant="secondary"
                onClick={() => addContact(4)} // CONTACT_LANDLINE
                style={{ marginBottom: 'var(--spacing-2)', width: '100%' }}
              >
                <span style={{ marginRight: 'var(--spacing-2)' }}><FaPhone /></span>
                Dodaj telefon stacjonarny
              </Button>
              <Button
                variant="secondary"
                onClick={() => addContact(8)} // CONTACT_EMAIL
                style={{ width: '100%' }}
              >
                <span style={{ marginRight: 'var(--spacing-2)' }}><FaPhone /></span>
                Dodaj email
              </Button>
            </div>
          )}

          {formData.contacts.map((contact, index) => {
            const contactTypes: Record<number, { label: string; placeholder: string }> = {
              1: { label: 'Telefon komórkowy', placeholder: '+48123456789' },
              4: { label: 'Telefon stacjonarny', placeholder: '+48123456789' },
              8: { label: 'Email', placeholder: 'email@example.com' },
              2: { label: 'Fax', placeholder: '+48123456789' },
              256: { label: 'WWW', placeholder: 'https://example.com' }
            };

            const typeInfo = contactTypes[contact.type] || { label: 'Kontakt', placeholder: '' };

            return (
              <div key={index} style={{ 
                marginBottom: 'var(--spacing-4)',
                padding: 'var(--spacing-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-2)' }}>
                  <label style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)' }}>
                    {typeInfo.label}
                  </label>
                  <Button
                    variant="error"
                    size="sm"
                    onClick={() => removeContact(index)}
                  >
                    Usuń
                  </Button>
                </div>
                <Input
                  type={contact.type === 8 ? 'email' : 'tel'}
                  value={contact.contact}
                  onChange={(e) => updateContact(index, { ...contact, contact: e.target.value })}
                  onBlur={(e) => {
                    const error = validateField('contact', e.target.value);
                    if (error) {
                      setFieldErrors(prev => ({ ...prev, [`contact_${index}`]: error }));
                    } else {
                      setFieldErrors(prev => {
                        const newErrors = { ...prev };
                        delete newErrors[`contact_${index}`];
                        return newErrors;
                      });
                    }
                  }}
                  placeholder={typeInfo.placeholder}
                  style={{ marginBottom: 'var(--spacing-2)' }}
                  inputMode={contact.type === 8 ? 'email' : 'tel'}
                  autoComplete={contact.type === 8 ? 'email' : 'tel'}
                />
                {fieldErrors[`contact_${index}`] && (
                  <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', marginBottom: 'var(--spacing-2)' }}>
                    {fieldErrors[`contact_${index}`]}
                  </div>
                )}
                <Input
                  type="text"
                  value={contact.name}
                  onChange={(e) => updateContact(index, { ...contact, name: e.target.value })}
                  placeholder="Nazwa kontaktu (opcjonalne)"
                />
              </div>
            );
          })}

          {errors.contacts && (
            <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', marginBottom: 'var(--spacing-2)' }}>
              {errors.contacts}
            </div>
          )}

          <div style={{ display: 'flex', gap: 'var(--spacing-3)', marginTop: 'var(--spacing-4)' }}>
            <Button variant="secondary" onClick={prevStep} block>
              Wstecz
            </Button>
            <Button variant="primary" onClick={nextStep} block>
              Dalej
            </Button>
          </div>
        </div>
      )}

      {/* Krok 6: PIN, płatności, zgody + Podsumowanie */}
      {step === 6 && (
        <div>
          <div style={{ display: 'grid', gap: 'var(--spacing-4)', marginBottom: 'var(--spacing-6)' }}>
            <div>
              <label style={{
                display: 'block',
                marginBottom: 'var(--spacing-1)',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 'var(--font-weight-medium)'
              }}>
                PIN (auto-generowany jeśli puste)
              </label>
              <Input
                type="text"
                value={formData.pin}
                onChange={(e) => setFormData(prev => ({ ...prev, pin: e.target.value }))}
                placeholder="Zostanie wygenerowany automatycznie"
                inputMode="numeric"
              />
            </div>

            <div>
              <label style={{
                display: 'block',
                marginBottom: 'var(--spacing-1)',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 'var(--font-weight-medium)'
              }}>
                Termin płatności
              </label>
              <select
                value={formData.paytime}
                onChange={(e) => setFormData(prev => ({ ...prev, paytime: Number(e.target.value) }))}
                style={{
                  width: '100%',
                  padding: 'var(--spacing-2)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border)',
                  fontSize: 'var(--font-size-base)'
                }}
              >
                <option value={-1}>Domyślny</option>
                <option value={0}>Natychmiast</option>
                <option value={7}>7 dni</option>
                <option value={10}>10 dni</option>
                <option value={14}>14 dni</option>
                <option value={21}>21 dni</option>
                <option value={30}>30 dni</option>
                <option value={60}>60 dni</option>
                <option value={90}>90 dni</option>
              </select>
            </div>

            <CollapsibleSection title="Zawieszenie odcięcia" icon={<FaLock />} defaultOpen={false}>
              <div style={{ display: 'grid', gap: 'var(--spacing-3)' }}>
                <div>
                  <label style={{
                    display: 'block',
                    marginBottom: 'var(--spacing-1)',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 'var(--font-weight-medium)'
                  }}>
                    Data zawieszenia
                  </label>
                  <Input
                    type="date"
                    value={formData.cutoffstop ? new Date(formData.cutoffstop * 1000).toISOString().split('T')[0] : ''}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      cutoffstop: e.target.value ? Math.floor(new Date(e.target.value).getTime() / 1000) : null 
                    }))}
                  />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.cutoffstopindefinitely}
                    onChange={(e) => setFormData(prev => ({ ...prev, cutoffstopindefinitely: e.target.checked }))}
                    style={{ width: '20px', height: '20px' }}
                  />
                  <span>Bezterminowo</span>
                </label>
              </div>
            </CollapsibleSection>

            <CollapsibleSection title="Zgody" icon={<FaInfoCircle />} defaultOpen={false}>
              <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                Zgody można skonfigurować później w szczegółach klienta.
              </div>
            </CollapsibleSection>

            <CollapsibleSection title="Notatki" icon={<FaInfoCircle />} defaultOpen={false}>
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: 'var(--spacing-1)',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 'var(--font-weight-medium)'
                }}>
                  Notatki
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  rows={4}
                  style={{
                    width: '100%',
                    padding: 'var(--spacing-2)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    fontSize: 'var(--font-size-base)',
                    fontFamily: 'inherit'
                  }}
                />
              </div>
            </CollapsibleSection>
          </div>

          {/* Podsumowanie */}
          <div style={{ 
            marginBottom: 'var(--spacing-4)',
            padding: 'var(--spacing-4)',
            backgroundColor: 'var(--color-bg-secondary)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--color-border)'
          }}>
            <h3 style={{ 
              marginBottom: 'var(--spacing-3)', 
              fontSize: 'var(--font-size-lg)',
              fontWeight: 'var(--font-weight-semibold)'
            }}>
              Podsumowanie
            </h3>
            
            <div style={{ display: 'grid', gap: 'var(--spacing-3)' }}>
              <div style={{ 
                padding: 'var(--spacing-2)',
                backgroundColor: 'var(--color-bg-primary)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer'
              }}
              onClick={() => setStep(1)}
              >
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginBottom: 'var(--spacing-1)' }}>
                  Typ i dane podstawowe
                </div>
                <div>
                  <strong>Typ:</strong> {formData.type === 0 ? 'Osoba prywatna' : 'Firma'}
                </div>
                <div>
                  <strong>Nazwa:</strong> {formData.name || ''} {formData.lastname}
                </div>
                {formData.type === 1 && formData.taxid && (
                  <div><strong>NIP:</strong> {formData.taxid}</div>
                )}
                {formData.type === 0 && formData.ssn && (
                  <div><strong>PESEL:</strong> {formData.ssn}</div>
                )}
              </div>

              {formData.addresses.length > 0 && (
                <div style={{ 
                  padding: 'var(--spacing-2)',
                  backgroundColor: 'var(--color-bg-primary)',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer'
                }}
                onClick={() => {
                  const billingIndex = formData.addresses.findIndex(a => a.location_address_type === 1);
                  if (billingIndex >= 0) setStep(3);
                  else setStep(4);
                }}
                >
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginBottom: 'var(--spacing-1)' }}>
                    Adresy
                  </div>
                  {formData.addresses.map((addr, idx) => (
                    <div key={idx} style={{ marginBottom: 'var(--spacing-1)' }}>
                      <strong>{addr.location_address_type === 1 ? 'Rozliczeniowy' : 'Korespondencyjny'}:</strong>{' '}
                      {addr.location_street_name} {addr.location_house}
                      {addr.location_flat && `/${addr.location_flat}`}
                      {addr.location_zip && `, ${addr.location_zip}`} {addr.location_city_name}
                    </div>
                  ))}
                </div>
              )}

              {formData.contacts.length > 0 && (
                <div style={{ 
                  padding: 'var(--spacing-2)',
                  backgroundColor: 'var(--color-bg-primary)',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer'
                }}
                onClick={() => setStep(5)}
                >
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginBottom: 'var(--spacing-1)' }}>
                    Kontakty
                  </div>
                  {formData.contacts.filter(c => c.contact.trim().length > 0).map((contact, idx) => {
                    const types: Record<number, string> = {
                      1: 'Tel. komórkowy',
                      4: 'Tel. stacjonarny',
                      8: 'Email',
                      2: 'Fax',
                      256: 'WWW'
                    };
                    return (
                      <div key={idx} style={{ marginBottom: 'var(--spacing-1)' }}>
                        <strong>{types[contact.type] || 'Kontakt'}:</strong> {contact.contact}
                        {contact.name && ` (${contact.name})`}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 'var(--spacing-3)' }}>
            <Button variant="secondary" onClick={prevStep} block>
              Wstecz
            </Button>
            <Button 
              variant="success" 
              onClick={handleSubmit} 
              disabled={loading}
              block
            >
              {loading ? 'Zapisywanie...' : 'Zapisz klienta'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientAddWizardNew;
