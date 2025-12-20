import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import Button from './ui/Button';
import Input from './ui/Input';
import { Card } from './ui/Card';
import AddressForm, { type AddressData } from './ui/AddressForm';
import { FaSave, FaArrowLeft, FaPlus, FaTrash } from 'react-icons/fa';

const CustomerEdit: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [activeTab, setActiveTab] = useState<'basic' | 'address' | 'contact' | 'other'>('basic');
    const [error, setError] = useState<string | null>(null);

    const [formData, setFormData] = useState<any>({
        name: '',
        lastname: '',
        status: 1, // Connected
        type: 1, // Private
        ten: '', // NIP
        ssn: '', // PESEL
        pin: '',
        info: '',
        notes: '',
        message: '',
        addresses: [],
        contacts: []
    });

    useEffect(() => {
        if (id) {
            loadCustomer();
        }
    }, [id]);

    const loadCustomer = async () => {
        try {
            setIsLoading(true);
            const data = await api.getClient(id!);

            // Przygotuj adresy - upewnij się, że mamy chociaż jeden (rozliczeniowy)
            let addresses = data.addresses || [];
            if (addresses.length === 0) {
                addresses = [{ location_address_type: 1 }]; // Domyślny pusty billing
            }

            setFormData({
                ...data,
                // Mapowanie pól jeśli API zwraca inne nazwy
                taxid: data.taxid || data.ten,
                addresses: addresses,
                contacts: data.contacts || []
            });
        } catch (err) {
            setError('Nie udało się pobrać danych klienta');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            setIsSaving(true);
            setError(null);
            await api.updateClient(id!, formData);
            navigate(`/clients/${id}`);
        } catch (err: any) {
            setError(err.message || 'Błąd zapisu');
        } finally {
            setIsSaving(false);
        }
    };

    const updateField = (field: string, value: any) => {
        setFormData((prev: any) => ({ ...prev, [field]: value }));
    };

    const handleAddressChange = (index: number, newAddress: AddressData) => {
        const newAddresses = [...formData.addresses];
        newAddresses[index] = newAddress;
        updateField('addresses', newAddresses);
    };

    const handleGetLocation = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    // Tutaj można by użyć geokodowania odwrotnego (Google/OpenStreetMap),
                    // ale LMS przechowuje tylko koordynaty w adresie,
                    // więc zapisujemy je, a backend/address form może je obsłużyć.
                    // W AddressForm pola są longitude/latitude, ale LMS może wymagać update'u.
                    // AddressForm nie mapuje inputów na lat/lon, więc to tylko placeholder dla buttona.
                    // W prawdziwym wdrożeniu należałoby tutaj pobrać adres z koordynatów.
                    // Na razie mockujemy/logujemy.
                    console.log('GPS:', position.coords);
                    alert('Pobrano współrzędne: ' + position.coords.latitude + ', ' + position.coords.longitude + '\n(Funkcja geokodowania wymaga zewnętrznego API)');
                },
                (error) => {
                    alert('Błąd GPS: ' + error.message);
                }
            );
        } else {
            alert('Geolokalizacja nie jest wspierana w tej przeglądarce.');
        }
    };

    const addContact = () => {
        setFormData((prev: any) => ({
            ...prev,
            contacts: [...prev.contacts, { type: 8, contact: '', name: '' }] // 8 = email, default
        }));
    };

    const removeContact = (index: number) => {
        setFormData((prev: any) => ({
            ...prev,
            contacts: prev.contacts.filter((_: any, i: number) => i !== index)
        }));
    };

    const updateContact = (index: number, field: string, value: any) => {
        const newContacts = [...formData.contacts];
        newContacts[index] = { ...newContacts[index], [field]: value };
        updateField('contacts', newContacts);
    };

    if (isLoading) {
        return <div className="p-4 text-center">Ładowanie...</div>;
    }

    return (
        <div className="customer-edit-page fade-in">
            <div className="header-actions" style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1rem',
                padding: '0 1rem'
            }}>
                <Button variant="ghost" onClick={() => navigate(-1)} style={{ paddingLeft: 0 }}>
                    <FaArrowLeft /> Wróć
                </Button>
                <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Edycja Klienta</h2>
                <Button variant="primary" onClick={handleSave} disabled={isSaving}>
                    {isSaving ? 'Zapis...' : <><FaSave /> Zapisz</>}
                </Button>
            </div>

            {error && (
                <div style={{ padding: '1rem', backgroundColor: '#ffebee', color: '#c62828', marginBottom: '1rem', margin: '0 1rem 1rem', borderRadius: '8px' }}>
                    {error}
                </div>
            )}

            {/* Tabs */}
            <div className="tabs" style={{
                display: 'flex',
                overflowX: 'auto',
                borderBottom: '1px solid var(--color-border)',
                marginBottom: '1rem',
                backgroundColor: 'var(--color-bg-card)',
                padding: '0 0.5rem'
            }}>
                {[
                    { id: 'basic', label: 'Podstawowe' },
                    { id: 'address', label: 'Adres' },
                    { id: 'contact', label: 'Kontakt' },
                    { id: 'other', label: 'Inne' }
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        style={{
                            padding: '1rem',
                            border: 'none',
                            background: 'none',
                            borderBottom: activeTab === tab.id ? '2px solid var(--color-primary)' : '2px solid transparent',
                            color: activeTab === tab.id ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                            fontWeight: activeTab === tab.id ? 600 : 400,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="content" style={{ padding: '0 1rem 2rem' }}>
                {activeTab === 'basic' && (
                    <Card>
                        <div style={{ display: 'grid', gap: '1.5rem' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-secondary)' }}>Imię</label>
                                <Input value={formData.name} onChange={(e) => updateField('name', e.target.value)} style={{ backgroundColor: 'var(--color-surface-variant)', border: '1px solid var(--color-border)' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-secondary)' }}>Nazwisko</label>
                                <Input value={formData.lastname} onChange={(e) => updateField('lastname', e.target.value)} style={{ backgroundColor: 'var(--color-surface-variant)', border: '1px solid var(--color-border)' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-secondary)' }}>Status</label>
                                <select
                                    value={formData.status}
                                    onChange={(e) => updateField('status', parseInt(e.target.value))}
                                    style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-surface-variant)', color: 'var(--color-text-primary)' }}
                                >
                                    <option value={1}>Zainteresowany</option>
                                    <option value={2}>W trakcie podłączania</option>
                                    <option value={3}>Podłączony</option>
                                    <option value={4}>Wypowiedziany</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-secondary)' }}>Typ</label>
                                <select
                                    value={formData.type}
                                    onChange={(e) => updateField('type', parseInt(e.target.value))}
                                    style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-surface-variant)', color: 'var(--color-text-primary)' }}
                                >
                                    <option value={0}>Osoba prywatna</option>
                                    <option value={1}>Firma</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-secondary)' }}>PESEL / SSN</label>
                                <Input value={formData.ssn} onChange={(e) => updateField('ssn', e.target.value)} style={{ backgroundColor: 'var(--color-surface-variant)', border: '1px solid var(--color-border)' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-secondary)' }}>NIP / Tax ID</label>
                                <Input value={formData.taxid || formData.ten} onChange={(e) => updateField('ten', e.target.value)} style={{ backgroundColor: 'var(--color-surface-variant)', border: '1px solid var(--color-border)' }} />
                            </div>
                        </div>
                    </Card>
                )}

                {activeTab === 'address' && (
                    <Card>
                        {formData.addresses.map((addr: any, index: number) => (
                            <div key={index} style={{ marginBottom: '1.5rem', borderBottom: index < formData.addresses.length - 1 ? '1px solid var(--color-border)' : 'none', paddingBottom: index < formData.addresses.length - 1 ? '1.5rem' : 0 }}>
                                <AddressForm
                                    address={addr}
                                    onChange={(newAddr) => handleAddressChange(index, newAddr)}
                                    onGetLocation={() => handleGetLocation()}
                                    addressType={addr.location_address_type}
                                />
                            </div>
                        ))}
                        {formData.addresses.length === 0 && <div className="text-secondary text-center py-4">Brak adresów</div>}
                    </Card>
                )}

                {activeTab === 'contact' && (
                    <div style={{ display: 'grid', gap: '1rem' }}>
                        {formData.contacts.map((contact: any, index: number) => (
                            <Card key={index} className="fade-in">
                                <div style={{ display: 'grid', gap: '0.75rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>Kontakt #{index + 1}</span>
                                        <button onClick={() => removeContact(index)} style={{ border: 'none', background: 'none', color: 'var(--color-error)', cursor: 'pointer' }}>
                                            <FaTrash />
                                        </button>
                                    </div>

                                    <select
                                        value={contact.type}
                                        onChange={(e) => updateContact(index, 'type', parseInt(e.target.value))}
                                        style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--color-border)' }}
                                    >
                                        <option value={1}>Telefon komórkowy</option>
                                        <option value={4}>Telefon stacjonarny</option>
                                        <option value={8}>Email</option>
                                        <option value={16}>Gadu-Gadu</option>
                                        <option value={32}>Skype</option>
                                        <option value={64}>Faks</option>
                                        <option value={128}>Strona WWW</option>
                                        <option value={256}>IM</option>
                                    </select>

                                    <Input
                                        placeholder="Wartość (np. numer telefonu, email)"
                                        value={contact.contact}
                                        onChange={(e) => updateContact(index, 'contact', e.target.value)}
                                    />

                                    <Input
                                        placeholder="Opis / Imię osoby kontaktowej"
                                        value={contact.name}
                                        onChange={(e) => updateContact(index, 'name', e.target.value)}
                                    />

                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', color: '#666', fontSize: '0.75rem' }}>
                                        {/* Here we could add checkboxes for flags (invoice, etc) if needed */}
                                        {/* For now keeping it simple as per MVP */}
                                    </div>
                                </div>
                            </Card>
                        ))}
                        <Button variant="secondary" onClick={addContact} style={{ marginTop: '0.5rem' }}>
                            <FaPlus /> Dodaj kontakt
                        </Button>
                    </div>
                )}

                {activeTab === 'other' && (
                    <Card>
                        <div style={{ display: 'grid', gap: '1rem' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-secondary)' }}>Kod PIN</label>
                                <Input value={formData.pin} onChange={(e) => updateField('pin', e.target.value)} style={{ backgroundColor: 'var(--color-surface-variant)', border: '1px solid var(--color-border)' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-secondary)' }}>Informacje (Info)</label>
                                <textarea
                                    value={formData.info}
                                    onChange={(e) => updateField('info', e.target.value)}
                                    rows={3}
                                    style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-input)', color: 'var(--color-text-primary)' }}
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-secondary)' }}>Notatki (Notes)</label>
                                <textarea
                                    value={formData.notes}
                                    onChange={(e) => updateField('notes', e.target.value)}
                                    rows={3}
                                    style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-input)', color: 'var(--color-text-primary)' }}
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-secondary)' }}>Ostrzeżenie (Message)</label>
                                <textarea
                                    value={formData.message}
                                    onChange={(e) => updateField('message', e.target.value)}
                                    rows={3}
                                    style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-surface-variant)', color: 'var(--color-text-primary)', borderColor: formData.message ? 'var(--color-warning)' : 'var(--color-border)' }}
                                />
                                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginTop: '0.25rem', display: 'block' }}>To ostrzeżenie wyświetli się na czerwono w widoku klienta.</span>
                            </div>
                        </div>
                    </Card>
                )}
            </div>
        </div>
    );
};

export default CustomerEdit;
