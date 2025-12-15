import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { Button, Input, CollapsibleSection, AddressForm, GusSearchInput } from '../ui';
import type { AddressData } from '../ui';
import { FaUser, FaBuilding, FaMapMarkerAlt, FaPhone, FaLock, FaInfoCircle, FaCheckCircle, FaArrowRight } from 'react-icons/fa';

interface ContactData {
  type: number;
  contact: string;
  name: string;
}

interface ConsentData {
  [key: string]: number; // -1 = brak, 0 = brak zgody, 1 = zgoda
}

const ClientAddWizardNew: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0); // Zaczynamy od kroku 0 - wybór typu klienta
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [gusDataLoaded, setGusDataLoaded] = useState(false); // Czy dane z GUS zostały załadowane
  
  const [formData, setFormData] = useState({
    // Krok 0: Typ klienta (osoba/firma)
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
    
    // Krok 2: Dokumenty tożsamości
    // Dla osób:
    ict: 0,
    icn: '',
    icexpires: null as number | null,
    ssn: '',
    // Dla firm:
    taxid: '',
    regon: '',
    rbe: '',
    rbename: '',
    
    // Krok 3-4: Adresy
    addresses: [] as AddressData[],
    sameAsBilling: false,
    
    // Krok 5: Kontakty
    contacts: [] as ContactData[],
    
    // Krok 6: PIN i płatności
    pin: '',
    paytime: -1,
    paytype: null as number | null,
    cutoffstop: null as number | null,
    cutoffstopindefinitely: false,
    
    // Krok 7: Zgody
    consents: {} as ConsentData,
    
    // Krok 8: Informacje dodatkowe
    info: '',
    message: '',
    notes: '',
    documentmemo: ''
  });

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
      const hasPhone = formData.contacts.some(c => c.type === 4); // CONTACT_LANDLINE
      const hasEmail = formData.contacts.some(c => c.type === 8); // CONTACT_EMAIL
      
      if (!hasPhone && !hasEmail) {
        newErrors.contacts = 'Wymagany jest co najmniej telefon lub email';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(step)) {
      setStep(prev => Math.min(prev + 1, 9));
    }
  };

  const prevStep = () => {
    setStep(prev => Math.max(prev - 1, 1));
    setErrors({});
  };


  // Obsługa GUS search - rozszerzona wersja z auto-wypełnieniem
  const handleGusSuccess = (data: any) => {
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
      
      // Auto-wypełnienie adresu jeśli dostępny
      // Obsługa dwóch formatów:
      // 1. Stary format: data.addresses (tablica) - z GUS REGON API
      // 2. Nowy format: data.location_street_name, data.location_city_name, etc. - z API Ministerstwa Finansów
      if (data.addresses && data.addresses.length > 0) {
        // Stary format - tablica adresów
        const gusAddress = data.addresses[0];
        updated.addresses = [{
          location_address_type: 1, // BILLING_ADDRESS
          location_country_id: 1, // Polska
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
        // Nowy format - adres bezpośrednio w obiekcie (z API Ministerstwa Finansów)
        updated.addresses = [{
          location_address_type: 1, // BILLING_ADDRESS
          location_country_id: 1, // Polska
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
    
    // Auto-przejście do następnego kroku po załadowaniu danych
    setTimeout(() => {
      if (step === 1) {
        setStep(2);
      }
    }, 500); // Krótkie opóźnienie dla lepszego UX
  };

  const handleGusError = (error: string) => {
    alert(`Błąd wyszukiwania GUS: ${error}`);
  };

  // Dodawanie adresu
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

  // Dodawanie kontaktu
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
      return { ...prev, contacts: newContacts };
    });
  };

  const removeContact = (index: number) => {
    setFormData(prev => ({
      ...prev,
      contacts: prev.contacts.filter((_, i) => i !== index)
    }));
  };

  // Pobieranie lokalizacji GPS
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

  // Submit
  const handleSubmit = async () => {
    if (!validateStep(step)) {
      return;
    }

    setLoading(true);
    try {
      // Przygotuj dane do wysłania
      const submitData = {
        ...formData,
        // Upewnij się, że adres rozliczeniowy istnieje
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
        // Konwersja contacts na format API
        contacts: formData.contacts.filter(c => c.contact.trim().length > 0)
      };

      const res = await api.createClient(submitData);
      alert('Klient dodany pomyślnie!');
      navigate(`/clients/${res.id}`);
    } catch (err: any) {
      console.error(err);
      const errorMsg = err?.message || 'Błąd podczas dodawania klienta';
      if (err?.details) {
        setErrors(err.details);
        alert(`Błędy walidacji:\n${Object.values(err.details).join('\n')}`);
      } else {
        alert(errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  // Progress bar - dynamiczny w zależności od typu klienta
  const totalSteps = formData.type === 1 ? 9 : 9; // Można dostosować
  const progress = step > 0 ? ((step / totalSteps) * 100) : 0;
  
  const stepTitles = formData.type === 1 ? [
    'Wybór typu',
    'Wyszukiwanie w GUS',
    'Dane firmy',
    'Adres rozliczeniowy',
    'Adres korespondencyjny',
    'Kontakty',
    'PIN i płatności',
    'Zgody',
    'Informacje dodatkowe',
    'Podsumowanie'
  ] : [
    'Wybór typu',
    'Dane podstawowe',
    'Dokumenty tożsamości',
    'Adres rozliczeniowy',
    'Adres korespondencyjny',
    'Kontakty',
    'PIN i płatności',
    'Zgody',
    'Informacje dodatkowe',
    'Podsumowanie'
  ];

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
            marginBottom: 'var(--spacing-4)',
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
            textAlign: 'center'
          }}>
            Krok {step} z {totalSteps}: {stepTitles[step] || stepTitles[step - 1]}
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
                setStep(1); // Dla firm przejdź do wyszukiwania NIP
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
            onClick={() => navigate('/clients')}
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
            // FIRMA - zaczynamy od wyszukiwania NIP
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
                onChange={(value) => setFormData(prev => ({ ...prev, taxid: value }))}
                onSuccess={handleGusSuccess}
                onError={handleGusError}
                label="Numer NIP"
                placeholder="1234567890"
                required
                autoSearch={true}
              />

              {/* Jeśli dane z GUS zostały załadowane, pokaż podsumowanie */}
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

              {/* Opcja ręcznego wprowadzenia jeśli nie znaleziono */}
              {!gusDataLoaded && (
                <div style={{
                  marginTop: 'var(--spacing-4)',
                  textAlign: 'center'
                }}>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setStep(2); // Przejdź do ręcznego wprowadzenia danych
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
            // OSOBA PRYWATNA - standardowy formularz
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
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Jan"
                  required
                />
                {errors.name && <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--spacing-1)' }}>{errors.name}</div>}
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
                  onChange={(e) => setFormData(prev => ({ ...prev, lastname: e.target.value }))}
                  placeholder="Kowalski"
                  required
                />
                {errors.lastname && <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--spacing-1)' }}>{errors.lastname}</div>}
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

      {/* Krok 2: Dokumenty tożsamości / Dla firm - podstawowe dane po GUS */}
      {step === 2 && (
        <div>
          {formData.type === 0 ? (
            // Osoba prywatna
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
                  onChange={(e) => setFormData(prev => ({ ...prev, ssn: e.target.value }))}
                  placeholder="12345678901"
                />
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
            // Firma - jeśli dane z GUS już załadowane, pokaż tylko do edycji
            <div style={{ display: 'grid', gap: 'var(--spacing-4)' }}>
              {gusDataLoaded ? (
                // Dane z GUS załadowane - pokaż podsumowanie z możliwością edycji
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
                // Ręczne wprowadzanie danych (jeśli nie znaleziono w GUS)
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
                    onChange={(value) => setFormData(prev => ({ ...prev, taxid: value }))}
                    onSuccess={handleGusSuccess}
                    onError={handleGusError}
                    label="NIP"
                    placeholder="1234567890"
                    autoSearch={true}
                  />
                  
                  <GusSearchInput
                    type="regon"
                    value={formData.regon}
                    onChange={(value) => setFormData(prev => ({ ...prev, regon: value }))}
                    onSuccess={handleGusSuccess}
                    onError={handleGusError}
                    label="REGON"
                    placeholder="123456789"
                  />
                  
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

      {/* Krok 4: Adres korespondencyjny */}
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
                onClick={() => addContact(4)} // CONTACT_LANDLINE
                style={{ marginBottom: 'var(--spacing-2)', width: '100%' }}
              >
                <span style={{ marginRight: 'var(--spacing-2)' }}><FaPhone /></span>
                Dodaj telefon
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
                  placeholder={typeInfo.placeholder}
                  style={{ marginBottom: 'var(--spacing-2)' }}
                />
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

      {/* Krok 6: PIN i płatności */}
      {step === 6 && (
        <div style={{ display: 'grid', gap: 'var(--spacing-4)' }}>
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

          <CollapsibleSection title="Zawieszenie odcięcia" icon={<FaLock />}>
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

      {/* Krok 7: Zgody */}
      {step === 7 && (
        <div>
          <div style={{ marginBottom: 'var(--spacing-4)', color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
            Zgody można skonfigurować później w szczegółach klienta.
          </div>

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

      {/* Krok 8: Informacje dodatkowe */}
      {step === 8 && (
        <div style={{ display: 'grid', gap: 'var(--spacing-4)' }}>
          <CollapsibleSection title="Informacje dodatkowe" icon={<FaInfoCircle />}>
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

          <CollapsibleSection title="Uwagi" icon={<FaInfoCircle />}>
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

          <CollapsibleSection title="Notatki" icon={<FaInfoCircle />}>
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

      {/* Krok 9: Podsumowanie */}
      {step === 9 && (
        <div>
          <div style={{ 
            marginBottom: 'var(--spacing-4)',
            padding: 'var(--spacing-4)',
            backgroundColor: 'var(--color-bg-secondary)',
            borderRadius: 'var(--radius-md)'
          }}>
            <h3 style={{ marginBottom: 'var(--spacing-3)', fontSize: 'var(--font-size-lg)' }}>
              Podsumowanie
            </h3>
            
            <div style={{ display: 'grid', gap: 'var(--spacing-3)' }}>
              <div>
                <strong>Typ:</strong> {formData.type === 0 ? 'Osoba prywatna' : 'Firma'}
              </div>
              <div>
                <strong>Nazwa:</strong> {formData.name} {formData.lastname}
              </div>
              {formData.type === 1 && formData.taxid && (
                <div>
                  <strong>NIP:</strong> {formData.taxid}
                </div>
              )}
              {formData.type === 0 && formData.ssn && (
                <div>
                  <strong>PESEL:</strong> {formData.ssn}
                </div>
              )}
              {formData.addresses.length > 0 && (
                <div>
                  <strong>Adresy:</strong> {formData.addresses.length}
                </div>
              )}
              {formData.contacts.length > 0 && (
                <div>
                  <strong>Kontakty:</strong> {formData.contacts.length}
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



