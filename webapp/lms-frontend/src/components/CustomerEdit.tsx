import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Button, Card, CardBody, CardHeader, Input } from './ui';
import AddressForm, { type AddressData } from './ui/AddressForm';
import { FaSave, FaArrowLeft, FaPlus, FaTrash, FaUser, FaInfoCircle, FaExclamationTriangle } from 'react-icons/fa';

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
        return (
            <div className="container" style={{ textAlign: 'center', padding: 'var(--spacing-12)' }}>
                <div className="spinner spinner-lg"></div>
                <p style={{ marginTop: 'var(--spacing-4)', color: 'var(--color-text-secondary)' }}>
                    Ładowanie danych klienta...
                </p>
            </div>
        );
    }

    const labelStyle = {
        display: 'block',
        marginBottom: '0.5rem',
        fontSize: '0.75rem',
        fontWeight: '600',
        textTransform: 'uppercase' as const,
        letterSpacing: '0.04em',
        color: 'var(--color-text-secondary)'
    };

    return (
        <div className="container fade-in">
            <div style={{ marginBottom: 'var(--spacing-4)' }}>
                <Button variant="ghost" onClick={() => navigate(-1)} style={{ paddingLeft: 0, marginBottom: '1rem' }}>
                    <FaArrowLeft /> Wróć
                </Button>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--color-primary)',
                            color: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1.25rem'
                        }}>
                            <FaUser />
                        </div>
                        <div>
                            <h1 className="page-title" style={{ fontSize: '1.5rem' }}>Edycja Klienta</h1>
                            <div style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
                                {formData.name} {formData.lastname}
                            </div>
                        </div>
                    </div>
                    <Button variant="primary" onClick={handleSave} disabled={isSaving}>
                        {isSaving ? 'Zapisywanie...' : <><FaSave /> Zapisz</>}
                    </Button>
                </div>
            </div>

            {error && (
                <div className="alert alert-error" style={{ marginBottom: 'var(--spacing-4)' }}>
                    {error}
                </div>
            )}

            {/* Tabs */}
            <div className="tabs" style={{
                display: 'flex',
                overflowX: 'auto',
                borderBottom: '1px solid var(--color-border)',
                marginBottom: '1rem',
                gap: '1rem'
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
                            padding: '1rem 0.5rem',
                            border: 'none',
                            background: 'none',
                            borderBottom: activeTab === tab.id ? '2px solid var(--color-primary)' : '2px solid transparent',
                            color: activeTab === tab.id ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                            fontWeight: activeTab === tab.id ? 600 : 400,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            transition: 'color 0.2s'
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="content">
                {activeTab === 'basic' && (
                    <Card>
                        <CardHeader>
                            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Dane Podstawowe</h3>
                        </CardHeader>
                        <CardBody>
                            <div style={{ display: 'grid', gap: '1.5rem' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <div>
                                        <label style={labelStyle}>Imię</label>
                                        <Input
                                            value={formData.name}
                                            onChange={(e) => updateField('name', e.target.value)}
                                            placeholder="Imię"
                                        />
                                    </div>
                                    <div>
                                        <label style={labelStyle}>Nazwisko</label>
                                        <Input
                                            value={formData.lastname}
                                            onChange={(e) => updateField('lastname', e.target.value)}
                                            placeholder="Nazwisko"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label style={labelStyle}>Status</label>
                                    <select
                                        className="form-select"
                                        value={formData.status}
                                        onChange={(e) => updateField('status', parseInt(e.target.value))}
                                    >
                                        <option value={1}>Zainteresowany</option>
                                        <option value={2}>W trakcie podłączania</option>
                                        <option value={3}>Podłączony</option>
                                        <option value={4}>Wypowiedziany</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={labelStyle}>Typ klienta</label>
                                    <select
                                        className="form-select"
                                        value={formData.type}
                                        onChange={(e) => updateField('type', parseInt(e.target.value))}
                                    >
                                        <option value={0}>Osoba prywatna</option>
                                        <option value={1}>Firma</option>
                                    </select>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <div>
                                        <label style={labelStyle}>PESEL / SSN</label>
                                        <Input
                                            value={formData.ssn}
                                            onChange={(e) => updateField('ssn', e.target.value)}
                                            placeholder="Numer PESEL"
                                        />
                                    </div>
                                    <div>
                                        <label style={labelStyle}>NIP / Tax ID</label>
                                        <Input
                                            value={formData.taxid || formData.ten}
                                            onChange={(e) => updateField('ten', e.target.value)}
                                            placeholder="Numer NIP"
                                        />
                                    </div>
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                )}

                {activeTab === 'address' && (
                    <div style={{ display: 'grid', gap: '1.5rem' }}>
                        {formData.addresses.map((addr: any, index: number) => (
                            <Card key={index}>
                                <CardHeader>
                                    <h3 style={{ margin: 0, fontSize: '1rem' }}>
                                        {addr.location_address_type === 1 ? 'Adres rozliczeniowy' : 'Adres korespondencyjny'}
                                    </h3>
                                </CardHeader>
                                <CardBody>
                                    <AddressForm
                                        address={addr}
                                        onChange={(newAddr) => handleAddressChange(index, newAddr)}
                                        onGetLocation={() => handleGetLocation()}
                                        addressType={addr.location_address_type}
                                    />
                                </CardBody>
                            </Card>
                        ))}
                        {formData.addresses.length === 0 && (
                            <div className="empty-state">
                                <p className="text-secondary">Brak zdefiniowanych adresów</p>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'contact' && (
                    <div style={{ display: 'grid', gap: '1rem' }}>
                        {formData.contacts.map((contact: any, index: number) => (
                            <Card key={index}>
                                <CardBody>
                                    <div style={{ display: 'grid', gap: '1rem' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-primary)' }}>
                                                Kontakt #{index + 1}
                                            </span>
                                            <Button variant="ghost" size="sm" onClick={() => removeContact(index)} style={{ color: 'var(--color-error)' }}>
                                                <FaTrash />
                                            </Button>
                                        </div>

                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem' }}>
                                            <select
                                                className="form-select"
                                                value={contact.type}
                                                onChange={(e) => updateContact(index, 'type', parseInt(e.target.value))}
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
                                                placeholder="Wartość (np. numer telefonu)"
                                                value={contact.contact}
                                                onChange={(e) => updateContact(index, 'contact', e.target.value)}
                                            />
                                        </div>

                                        <Input
                                            label="Opis / Osoba kontaktowa"
                                            placeholder="np. Biuro, Księgowość"
                                            value={contact.name}
                                            onChange={(e) => updateContact(index, 'name', e.target.value)}
                                        />
                                    </div>
                                </CardBody>
                            </Card>
                        ))}
                        <Button variant="secondary" onClick={addContact} block>
                            <FaPlus /> Dodaj kontakt
                        </Button>
                    </div>
                )}

                {activeTab === 'other' && (
                    <Card>
                        <CardHeader>
                            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Inne ustawienia</h3>
                        </CardHeader>
                        <CardBody>
                            <div style={{ display: 'grid', gap: '1.5rem' }}>
                                <div>
                                    <label style={labelStyle}>Kod PIN</label>
                                    <Input
                                        value={formData.pin}
                                        onChange={(e) => updateField('pin', e.target.value)}
                                        placeholder="Kod PIN klienta"
                                    />
                                </div>
                                <div className="divider" />
                                <div>
                                    <label style={labelStyle}>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <FaInfoCircle /> Informacje (Info)
                                        </span>
                                    </label>
                                    <textarea
                                        className="input"
                                        value={formData.info}
                                        onChange={(e) => updateField('info', e.target.value)}
                                        rows={3}
                                        placeholder="Dodatkowe informacje..."
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Notatki (Notes)</label>
                                    <textarea
                                        className="input"
                                        value={formData.notes}
                                        onChange={(e) => updateField('notes', e.target.value)}
                                        rows={3}
                                        placeholder="Notatki wewnętrzne..."
                                    />
                                </div>
                                <div>
                                    <label style={{ ...labelStyle, color: 'var(--color-warning)' }}>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <FaExclamationTriangle /> Ostrzeżenie (Message)
                                        </span>
                                    </label>
                                    <textarea
                                        className="input"
                                        value={formData.message}
                                        onChange={(e) => updateField('message', e.target.value)}
                                        rows={3}
                                        style={{ borderColor: formData.message ? 'var(--color-warning)' : undefined }}
                                        placeholder="Wiadomość wyświetlana jako ostrzeżenie..."
                                    />
                                    <span className="form-help">
                                        To ostrzeżenie wyświetli się na czerwono w widoku klienta.
                                    </span>
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                )}
            </div>
        </div>
    );
};

export default CustomerEdit;
