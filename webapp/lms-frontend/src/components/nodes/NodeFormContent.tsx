import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Button, Input, CollapsibleSection } from '../ui';

import MacAddressInput from './MacAddressInput';
import IPSelectionModal from './IPSelectionModal';
import NetDevSelect from './NetDevSelect';
import {
    validateNodeName,
    validateIPAddress,
    validateMACAddresses,
    validateNetworkId,
    validateGPSCoordinates
} from '../../utils/nodeValidation';
import {
    FaArrowLeft,
    FaArrowRight,
    FaCheckCircle,
    FaClock,
    FaMapMarkerAlt,
    FaPlus,
    FaNetworkWired
} from 'react-icons/fa';

interface Network {
    id: number;
    name: string;
    address?: string;
}

interface NodeFormData {
    name: string;
    netid: number | null;
    ipaddr: string;
    macs: string[];
    latitude: number | null;
    longitude: number | null;
    location: string;
    info: string;
    login: string;
    passwd: string;
    access: 0 | 1;
    warning: 0 | 1;
    reuse: boolean;

    // NetDev fields
    netdev: number | null;
    linktype: number;
    linkspeed: number;
}

interface FormErrors {
    [key: string]: string;
}

const DRAFT_STORAGE_KEY = 'addNodeDraft';

interface NodeFormContentProps {
    clientId: string;
    onSuccess: () => void;
    onCancel: () => void;
}

const NodeFormContent: React.FC<NodeFormContentProps> = ({ clientId, onSuccess, onCancel }) => {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [networksLoading, setNetworksLoading] = useState(true);
    const [gettingLocation, setGettingLocation] = useState(false);
    const [errors, setErrors] = useState<FormErrors>({});
    const [networks, setNetworks] = useState<Network[]>([]);
    const [availableIPs, setAvailableIPs] = useState<string[]>([]);
    const [firstFreeLoading, setFirstFreeLoading] = useState(false);
    const [isIPModalOpen, setIsIPModalOpen] = useState(false);

    const [formData, setFormData] = useState<NodeFormData>({
        name: '',
        netid: null,
        ipaddr: '',
        macs: [''],
        latitude: null,
        longitude: null,
        location: '',
        info: '',
        login: '',
        passwd: '',
        access: 1,
        warning: 0,
        reuse: false,
        netdev: null,
        linktype: 0,
        linkspeed: 100000
    });

    // Load networks on mount
    useEffect(() => {
        loadNetworks();
        loadDraft();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [clientId]);

    // Auto-save draft
    useEffect(() => {
        if (step > 0 && clientId) {
            saveDraft();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData, step, clientId]);

    // Load available IPs when network changes
    useEffect(() => {
        const fetchSuggestions = async () => {
            if (formData.netid) {
                setFormData(prev => ({ ...prev, ipaddr: '' })); // Clear IP when network changes
                setFirstFreeLoading(true);
                try {
                    const result = await api.getSuggestedIps(formData.netid);
                    if (result?.ips) {
                        setAvailableIPs(result.ips);
                        // Auto-fill only if IP is empty
                        if (result.ips.length > 0) {
                            setFormData(prev => ({ ...prev, ipaddr: result.ips[0] }));
                        }
                    }
                } catch (err) {
                    console.error('Error fetching suggested IPs:', err);
                } finally {
                    setFirstFreeLoading(false);
                }
            }
        };

        fetchSuggestions();
    }, [formData.netid]);

    const loadNetworks = async () => {
        setNetworksLoading(true);
        try {
            const data = await api.getNetworks();
            setNetworks(data);
            // Set first network as default if available
            if (data.length > 0 && !formData.netid) {
                setFormData(prev => ({ ...prev, netid: data[0].id }));
            }
        } catch (err) {
            console.error('Error loading networks:', err);
            alert('Nie udało się załadować sieci');
        } finally {
            setNetworksLoading(false);
        }
    };

    const saveDraft = () => {
        if (clientId) {
            const draftKey = `${DRAFT_STORAGE_KEY}_${clientId}`;
            localStorage.setItem(draftKey, JSON.stringify({ formData, step }));
        }
    };

    const loadDraft = () => {
        if (clientId) {
            const draftKey = `${DRAFT_STORAGE_KEY}_${clientId}`;
            const draft = localStorage.getItem(draftKey);
            if (draft) {
                try {
                    const parsed = JSON.parse(draft);
                    const userConfirmed = window.confirm('Znaleziono niezapisany formularz. Czy chcesz go wznowić?');
                    if (userConfirmed) {
                        setFormData(parsed.formData);
                        setStep(parsed.step || 1);
                    } else {
                        localStorage.removeItem(draftKey);
                    }
                } catch (e) {
                    console.error('Error loading draft:', e);
                    localStorage.removeItem(draftKey);
                }
            }
        }
    };

    const clearDraft = () => {
        if (clientId) {
            const draftKey = `${DRAFT_STORAGE_KEY}_${clientId}`;
            localStorage.removeItem(draftKey);
        }
    };

    const validateStep = (stepNum: number): boolean => {
        const newErrors: FormErrors = {};

        if (stepNum === 1) {
            // Validate basic info
            const nameValidation = validateNodeName(formData.name);
            if (!nameValidation.isValid) {
                newErrors.name = nameValidation.error || '';
            }

            const netValidation = validateNetworkId(formData.netid);
            if (!netValidation.isValid) {
                newErrors.netid = netValidation.error || '';
            }

            // Validate network addressing
            const ipValidation = validateIPAddress(formData.ipaddr);
            if (!ipValidation.isValid) {
                newErrors.ipaddr = ipValidation.error || '';
            }

            const macsValidation = validateMACAddresses(formData.macs);
            if (!macsValidation.isValid) {
                newErrors.macs = macsValidation.error || '';
            }
        }

        if (stepNum === 2) {
            // Step 2 is optional, only validate if values are provided
            const gpsValidation = validateGPSCoordinates(formData.latitude, formData.longitude);
            if (!gpsValidation.isValid) {
                newErrors.gps = gpsValidation.error || '';
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const nextStep = () => {
        if (validateStep(step)) {
            setStep(prev => Math.min(prev + 1, 2));
            setErrors({});
        }
    };

    const prevStep = () => {
        setStep(prev => Math.max(prev - 1, 1));
        setErrors({});
    };

    const skipStep = () => {
        // Only step 2 is optional
        if (step === 2) {
            handleSubmit();
        }
    };

    const addMac = () => {
        setFormData(prev => ({
            ...prev,
            macs: [...prev.macs, '']
        }));
    };

    const removeMac = (index: number) => {
        if (formData.macs.length > 1) {
            setFormData(prev => ({
                ...prev,
                macs: prev.macs.filter((_, i) => i !== index)
            }));
        }
    };

    const updateMac = (index: number, value: string) => {
        setFormData(prev => {
            const updatedMacs = prev.macs.map((mac, i) => i === index ? value : mac);
            const nextState: NodeFormData = { ...prev, macs: updatedMacs };

            if (index === 0 && !prev.name.trim()) {
                const normalized = value.replace(/[^a-fA-F0-9]/g, '').toUpperCase();
                if (normalized.length >= 6) {
                    nextState.name = `NODE-${normalized.slice(-6)}`;
                }
            }

            return nextState;
        });
    };

    const handleGetLocation = () => {
        if (!navigator.geolocation) {
            alert('Geolokalizacja nie jest wspierana przez przeglądarkę');
            return;
        }

        setGettingLocation(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setFormData(prev => ({
                    ...prev,
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                }));
                setGettingLocation(false);
            },
            (error) => {
                console.error('Geolocation error:', error);
                alert('Nie udało się pobrać lokalizacji. Sprawdź uprawnienia przeglądarki.');
                setGettingLocation(false);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    };

    const handleSubmit = async () => {
        if (step < 2) {
            nextStep();
            return;
        }

        if (!validateStep(step)) {
            return;
        }

        if (!clientId) {
            alert('Brak ID klienta');
            return;
        }

        setLoading(true);
        try {
            // Filter out empty MACs
            const validMacs = formData.macs.filter(mac => mac.trim().length > 0);

            const submitData = {
                name: formData.name.trim(),

                ip_address: formData.ipaddr.trim(),
                mac_address: validMacs[0], // Primary MAC
                macs: validMacs, // All MACs
                network_id: formData.netid,
                latitude: formData.latitude,
                longitude: formData.longitude,
                location: formData.location.trim() || undefined,
                info: formData.info.trim() || undefined,
                login: formData.login.trim() || undefined,
                passwd: formData.passwd.trim() || undefined,
                access: formData.access,
                warning: formData.warning,

                // NetDev
                netdev: formData.netdev || undefined,
                linktype: formData.linktype,
                linkspeed: formData.linkspeed
            };

            await api.createNode(clientId, submitData);

            // Clear draft on success
            clearDraft();

            if (formData.reuse) {
                alert('Węzeł zapisany. Możesz dodać kolejny.');
                setFormData(prev => ({
                    ...prev,
                    name: '',
                    ipaddr: '',
                    macs: [''],
                    latitude: null,
                    longitude: null,
                    location: '',
                    info: '',
                    login: '',
                    passwd: ''
                }));
                setStep(1);
            } else {
                // Show success message
                alert('Węzeł został pomyślnie dodany!');
                onSuccess();
            }
        } catch (err: unknown) {
            console.error('Error creating node:', err);
            alert(err instanceof Error ? err.message : 'Nie udało się dodać węzła. Spróbuj ponownie.');
        } finally {
            setLoading(false);
        }
    };

    const totalSteps = 2;
    const progress = (step / totalSteps) * 100;
    const estimatedTime = Math.ceil((totalSteps - step) * 0.5); // ~30s per step

    if (networksLoading) {
        return (
            <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '200px',
                gap: 'var(--spacing-4)'
            }}>
                <div className="spinner spinner-lg"></div>
                <p style={{ color: 'var(--color-text-secondary)' }}>Ładowanie sieci...</p>
            </div>
        );
    }

    return (
        <div style={{
            padding: 'var(--spacing-4)',
            maxWidth: '600px',
            margin: '0 auto',
            paddingBottom: 'calc(var(--spacing-4) + env(safe-area-inset-bottom))'
        }}>
            {/* Header */}
            <div style={{ marginBottom: 'var(--spacing-4)' }}>
                <button
                    onClick={onCancel}
                    style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-text-secondary)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--spacing-2)',
                        padding: 0,
                        marginBottom: 'var(--spacing-3)',
                        fontSize: 'var(--font-size-base)'
                    }}
                >
                    <FaArrowLeft /> Wróć
                </button>

                <h2 style={{
                    marginBottom: 'var(--spacing-4)',
                    fontSize: 'var(--font-size-2xl)',
                    fontWeight: 'var(--font-weight-bold)',
                    color: 'var(--color-text-primary)'
                }}>
                    Dodaj nowy węzeł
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
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <span>
                        Krok {step} z {totalSteps}
                        {step === 2 && <span style={{ color: 'var(--color-text-tertiary)', marginLeft: 'var(--spacing-1)' }}>(opcjonalne)</span>}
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
            </div>

            {/* Step 1: Basic Information */}
            {step === 1 && (
                <div>
                    <h3 style={{
                        fontSize: 'var(--font-size-lg)',
                        fontWeight: 'var(--font-weight-semibold)',
                        marginBottom: 'var(--spacing-4)',
                        color: 'var(--color-text-primary)'
                    }}>
                        Podstawowe informacje
                    </h3>

                    <div style={{ display: 'grid', gap: 'var(--spacing-4)' }}>
                        {/* Node Name */}
                        <div>
                            <label style={{
                                display: 'block',
                                marginBottom: 'var(--spacing-1)',
                                fontSize: 'var(--font-size-sm)',
                                fontWeight: 'var(--font-weight-medium)',
                                color: 'var(--color-text-primary)'
                            }}>
                                Nazwa węzła *
                            </label>
                            <Input
                                type="text"
                                value={formData.name}
                                onChange={(e) => {
                                    setFormData(prev => ({ ...prev, name: e.target.value }));
                                    if (errors.name) {
                                        setErrors(prev => ({ ...prev, name: '' }));
                                    }
                                }}
                                placeholder="np. Komputer-01"
                                disabled={loading}
                                autoFocus
                            />
                            {errors.name && (
                                <div style={{
                                    color: 'var(--color-error)',
                                    fontSize: 'var(--font-size-sm)',
                                    marginTop: 'var(--spacing-1)'
                                }}>
                                    {errors.name}
                                </div>
                            )}
                        </div>

                        {/* Network Selection */}
                        <div>
                            <label style={{
                                display: 'block',
                                marginBottom: 'var(--spacing-1)',
                                fontSize: 'var(--font-size-sm)',
                                fontWeight: 'var(--font-weight-medium)',
                                color: 'var(--color-text-primary)'
                            }}>
                                Sieć *
                            </label>
                            <select
                                value={formData.netid || ''}
                                onChange={(e) => {
                                    const netid = e.target.value ? Number(e.target.value) : null;
                                    setFormData(prev => ({ ...prev, netid }));
                                    if (errors.netid) {
                                        setErrors(prev => ({ ...prev, netid: '' }));
                                    }
                                }}
                                disabled={loading || networks.length === 0}
                                className="form-select"
                                style={{
                                    border: `1px solid ${errors.netid ? 'var(--color-error)' : 'var(--color-border)'}`,
                                    cursor: loading ? 'not-allowed' : 'pointer'
                                }}
                            >
                                <option value="">Wybierz sieć</option>
                                {networks.map(net => (
                                    <option key={net.id} value={net.id}>
                                        {net.name} {net.address && `(${net.address})`}
                                    </option>
                                ))}
                            </select>
                            {errors.netid && (
                                <div style={{
                                    color: 'var(--color-error)',
                                    fontSize: 'var(--font-size-sm)',
                                    marginTop: 'var(--spacing-1)'
                                }}>
                                    {errors.netid}
                                </div>
                            )}
                            {networks.length === 0 && (
                                <div style={{
                                    color: 'var(--color-warning)',
                                    fontSize: 'var(--font-size-sm)',
                                    marginTop: 'var(--spacing-1)'
                                }}>
                                    Brak dostępnych sieci
                                </div>
                            )}
                        </div>

                        {/* IP Address Selection with Chips */}
                        <div>
                            <label style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--spacing-2)',
                                marginBottom: 'var(--spacing-1)',
                                fontSize: 'var(--font-size-sm)',
                                fontWeight: 'var(--font-weight-medium)',
                                color: 'var(--color-text-primary)'
                            }}>
                                <FaNetworkWired />
                                Adres IP *
                            </label>

                            <div style={{ display: 'flex', gap: 'var(--spacing-2)', alignItems: 'center' }}>
                                <div style={{ position: 'relative', flex: 1 }}>
                                    <Input
                                        type="text"
                                        value={formData.ipaddr}
                                        onChange={(e) => {
                                            setFormData(prev => ({ ...prev, ipaddr: e.target.value }));
                                            if (errors.ipaddr) {
                                                setErrors(prev => ({ ...prev, ipaddr: '' }));
                                            }
                                        }}
                                        placeholder="Wpisz lub wybierz adres IP"
                                        disabled={loading}
                                        style={{
                                            fontFamily: 'var(--font-family-mono)',
                                            paddingRight: firstFreeLoading ? 'var(--spacing-12)' : 'var(--spacing-2)'
                                        }}
                                    />
                                    {firstFreeLoading && (
                                        <div style={{
                                            position: 'absolute',
                                            right: 'var(--spacing-3)',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            fontSize: 'var(--font-size-xs)',
                                            color: 'var(--color-text-tertiary)',
                                            pointerEvents: 'none'
                                        }}>
                                            Pobieranie...
                                        </div>
                                    )}
                                </div>

                                <Button
                                    variant="secondary"
                                    onClick={() => setIsIPModalOpen(true)}
                                    disabled={!formData.netid || loading}
                                    title="Wybierz z listy"
                                >
                                    Lista
                                </Button>
                            </div>

                            {/* Quick Select Chips */}
                            {availableIPs.length > 0 && (
                                <div style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: 'var(--spacing-2)',
                                    marginTop: 'var(--spacing-2)'
                                }}>
                                    {availableIPs.slice(0, 3).map(ip => (
                                        <button
                                            key={ip}
                                            type="button"
                                            onClick={() => setFormData(prev => ({ ...prev, ipaddr: ip }))}
                                            style={{
                                                background: formData.ipaddr === ip ? 'var(--color-primary-light)' : 'var(--color-bg-secondary)',
                                                color: formData.ipaddr === ip ? 'var(--color-primary)' : 'var(--color-text-primary)',
                                                border: `1px solid ${formData.ipaddr === ip ? 'var(--color-primary)' : 'var(--color-border)'}`,
                                                borderRadius: 'var(--radius-full)',
                                                padding: '4px 12px',
                                                fontSize: 'var(--font-size-xs)',
                                                cursor: 'pointer',
                                                fontFamily: 'var(--font-family-mono)'
                                            }}
                                        >
                                            {ip}
                                        </button>
                                    ))}
                                    {availableIPs.length > 3 && (
                                        <button
                                            type="button"
                                            onClick={() => setIsIPModalOpen(true)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                color: 'var(--color-primary)',
                                                fontSize: 'var(--font-size-xs)',
                                                cursor: 'pointer',
                                                textDecoration: 'underline'
                                            }}
                                        >
                                            Więcej...
                                        </button>
                                    )}
                                </div>
                            )}

                            {errors.ipaddr && (
                                <div style={{
                                    color: 'var(--color-error)',
                                    fontSize: 'var(--font-size-sm)',
                                    marginTop: 'var(--spacing-1)'
                                }}>
                                    {errors.ipaddr}
                                </div>
                            )}
                        </div>

                        {/* MAC Addresses */}
                        <div>
                            <label style={{
                                display: 'block',
                                marginBottom: 'var(--spacing-2)',
                                fontSize: 'var(--font-size-sm)',
                                fontWeight: 'var(--font-weight-medium)',
                                color: 'var(--color-text-primary)'
                            }}>
                                Adresy MAC *
                                {formData.macs.length > 1 && (
                                    <span style={{
                                        fontWeight: 'normal',
                                        color: 'var(--color-text-secondary)',
                                        marginLeft: 'var(--spacing-2)'
                                    }}>
                                        ({formData.macs.filter(m => m.trim()).length} adresów)
                                    </span>
                                )}
                            </label>

                            {formData.macs.map((mac, index) => (
                                <MacAddressInput
                                    key={index}
                                    value={mac}
                                    onChange={(value) => updateMac(index, value)}
                                    onRemove={() => removeMac(index)}
                                    showRemove={formData.macs.length > 1}
                                    disabled={loading}
                                    autoFocus={index === 0}
                                />
                            ))}

                            {errors.macs && (
                                <div style={{
                                    color: 'var(--color-error)',
                                    fontSize: 'var(--font-size-sm)',
                                    marginTop: 'var(--spacing-1)'
                                }}>
                                    {errors.macs}
                                </div>
                            )}

                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={addMac}
                                disabled={loading}
                                style={{
                                    marginTop: 'var(--spacing-2)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 'var(--spacing-2)'
                                }}
                            >
                                <FaPlus /> Dodaj kolejny MAC
                            </Button>
                        </div>
                    </div>

                    <div style={{
                        display: 'flex',
                        gap: 'var(--spacing-3)',
                        marginTop: 'var(--spacing-6)'
                    }}>
                        <Button
                            variant="secondary"
                            onClick={onCancel}
                            block
                            disabled={loading}
                        >
                            Anuluj
                        </Button>
                        <Button
                            variant="primary"
                            onClick={nextStep}
                            block
                            disabled={loading}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 'var(--spacing-2)'
                            }}
                        >
                            <span>Dalej</span>
                            <FaArrowRight />
                        </Button>
                    </div>
                </div>
            )}

            {/* Step 2: Optional Information */}
            {step === 2 && (
                <div>
                    <h3 style={{
                        fontSize: 'var(--font-size-lg)',
                        fontWeight: 'var(--font-weight-semibold)',
                        marginBottom: 'var(--spacing-2)',
                        color: 'var(--color-text-primary)'
                    }}>
                        Informacje dodatkowe
                    </h3>
                    <p style={{
                        fontSize: 'var(--font-size-sm)',
                        color: 'var(--color-text-secondary)',
                        marginBottom: 'var(--spacing-4)'
                    }}>
                        Ten krok jest opcjonalny. Możesz pominąć i uzupełnić te dane później.
                    </p>

                    <div style={{ display: 'grid', gap: 'var(--spacing-4)' }}>
                        {/* GPS Location */}
                        <div>
                            <label style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--spacing-2)',
                                marginBottom: 'var(--spacing-2)',
                                fontSize: 'var(--font-size-sm)',
                                fontWeight: 'var(--font-weight-medium)',
                                color: 'var(--color-text-primary)'
                            }}>
                                <FaMapMarkerAlt />
                                Lokalizacja GPS
                            </label>

                            {formData.latitude && formData.longitude ? (
                                <div style={{
                                    padding: 'var(--spacing-3)',
                                    backgroundColor: 'var(--color-bg-secondary)',
                                    borderRadius: 'var(--radius-md)',
                                    marginBottom: 'var(--spacing-2)'
                                }}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 'var(--spacing-2)',
                                        marginBottom: 'var(--spacing-2)',
                                        color: 'var(--color-success)',
                                        fontWeight: 'var(--font-weight-medium)'
                                    }}>
                                        <FaCheckCircle />
                                        <span>Lokalizacja pobrana</span>
                                    </div>
                                    <div style={{
                                        fontSize: 'var(--font-size-sm)',
                                        fontFamily: 'var(--font-family-mono)',
                                        color: 'var(--color-text-secondary)'
                                    }}>
                                        {formData.latitude.toFixed(6)}, {formData.longitude.toFixed(6)}
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setFormData(prev => ({ ...prev, latitude: null, longitude: null }))}
                                        style={{ marginTop: 'var(--spacing-2)' }}
                                    >
                                        Wyczyść lokalizację
                                    </Button>
                                </div>
                            ) : (
                                <Button
                                    variant="secondary"
                                    onClick={handleGetLocation}
                                    disabled={gettingLocation || loading}
                                    block
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: 'var(--spacing-2)'
                                    }}
                                >
                                    <FaMapMarkerAlt />
                                    <span>{gettingLocation ? 'Pobieranie...' : 'Pobierz lokalizację GPS'}</span>
                                </Button>
                            )}

                            {errors.gps && (
                                <div style={{
                                    color: 'var(--color-error)',
                                    fontSize: 'var(--font-size-sm)',
                                    marginTop: 'var(--spacing-1)'
                                }}>
                                    {errors.gps}
                                </div>
                            )}
                        </div>

                        {/* Text Location */}
                        <div>
                            <label style={{
                                display: 'block',
                                marginBottom: 'var(--spacing-1)',
                                fontSize: 'var(--font-size-sm)',
                                fontWeight: 'var(--font-weight-medium)',
                                color: 'var(--color-text-primary)'
                            }}>
                                Lokalizacja tekstowa
                            </label>
                            <Input
                                type="text"
                                value={formData.location}
                                onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                                placeholder="np. Piętro 2, pokój 201"
                                disabled={loading}
                            />
                            <div style={{
                                fontSize: 'var(--font-size-xs)',
                                color: 'var(--color-text-tertiary)',
                                marginTop: 'var(--spacing-1)'
                            }}>
                                Opis tekstowy lokalizacji urządzenia
                            </div>
                        </div>

                        {/* Notes */}
                        <div>
                            <label style={{
                                display: 'block',
                                marginBottom: 'var(--spacing-1)',
                                fontSize: 'var(--font-size-sm)',
                                fontWeight: 'var(--font-weight-medium)',
                                color: 'var(--color-text-primary)'
                            }}>
                                Notatki / Informacje
                            </label>
                            <textarea
                                value={formData.info}
                                onChange={(e) => setFormData(prev => ({ ...prev, info: e.target.value }))}
                                placeholder="Dodatkowe informacje o węźle..."
                                rows={4}
                                disabled={loading}
                                style={{
                                    width: '100%',
                                    padding: 'var(--spacing-3)',
                                    borderRadius: 'var(--radius-md)',
                                    border: '1px solid var(--color-border)',
                                    backgroundColor: loading ? 'var(--color-bg-secondary)' : 'var(--color-bg-primary)',
                                    color: 'var(--color-text-primary)',
                                    fontSize: 'var(--font-size-base)',
                                    fontFamily: 'inherit',
                                    resize: 'vertical',
                                    outline: 'none',
                                    transition: 'border-color var(--transition-fast)'
                                }}
                                onFocus={(e) => {
                                    e.currentTarget.style.borderColor = 'var(--color-primary)';
                                }}
                                onBlur={(e) => {
                                    e.currentTarget.style.borderColor = 'var(--color-border)';
                                }}
                            />
                        </div>

                        {/* Network Device Link */}
                        <CollapsibleSection title="Podłączenie do urządzenia sieciowego" defaultOpen={false}>
                            <div style={{ display: 'grid', gap: 'var(--spacing-4)' }}>
                                <NetDevSelect
                                    value={formData.netdev}
                                    onChange={(val) => setFormData(prev => ({ ...prev, netdev: val }))}
                                    disabled={loading}
                                />

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-3)' }}>
                                    <div>
                                        <label style={{
                                            display: 'block',
                                            marginBottom: 'var(--spacing-1)',
                                            fontSize: 'var(--font-size-sm)',
                                            fontWeight: 'var(--font-weight-medium)',
                                            color: 'var(--color-text-primary)'
                                        }}>
                                            Typ medium
                                        </label>
                                        <select
                                            className="form-select"
                                            value={formData.linktype}
                                            onChange={(e) => setFormData(prev => ({ ...prev, linktype: Number(e.target.value) }))}
                                            disabled={loading}
                                        >
                                            <option value={0}>Przewodowe</option>
                                            <option value={1}>Bezprzewodowe</option>
                                            <option value={2}>Światłowód</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label style={{
                                            display: 'block',
                                            marginBottom: 'var(--spacing-1)',
                                            fontSize: 'var(--font-size-sm)',
                                            fontWeight: 'var(--font-weight-medium)',
                                            color: 'var(--color-text-primary)'
                                        }}>
                                            Prędkość
                                        </label>
                                        <select
                                            className="form-select"
                                            value={formData.linkspeed}
                                            onChange={(e) => setFormData(prev => ({ ...prev, linkspeed: Number(e.target.value) }))}
                                            disabled={loading}
                                        >
                                            <option value={10000}>10 Mbit/s</option>
                                            <option value={25000}>25 Mbit/s</option>
                                            <option value={54000}>54 Mbit/s</option>
                                            <option value={100000}>100 Mbit/s</option>
                                            <option value={200000}>200 Mbit/s</option>
                                            <option value={300000}>300 Mbit/s</option>
                                            <option value={1000000}>1 Gbit/s</option>
                                            <option value={10000000}>10 Gbit/s</option>
                                            <option value={40000000}>40 Gbit/s</option>
                                            <option value={0}>Nieznana</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </CollapsibleSection>

                        <CollapsibleSection title="Uwierzytelnianie i status">
                            <div style={{ display: 'grid', gap: 'var(--spacing-4)' }}>
                                <div>
                                    <label style={{
                                        display: 'block',
                                        marginBottom: 'var(--spacing-1)',
                                        fontSize: 'var(--font-size-sm)',
                                        fontWeight: 'var(--font-weight-medium)',
                                        color: 'var(--color-text-primary)'
                                    }}>
                                        Login (opcjonalnie)
                                    </label>
                                    <Input
                                        type="text"
                                        value={formData.login}
                                        onChange={(e) => setFormData(prev => ({ ...prev, login: e.target.value }))}
                                        placeholder="np. admin"
                                        disabled={loading}
                                    />
                                </div>

                                <div>
                                    <label style={{
                                        display: 'block',
                                        marginBottom: 'var(--spacing-1)',
                                        fontSize: 'var(--font-size-sm)',
                                        fontWeight: 'var(--font-weight-medium)',
                                        color: 'var(--color-text-primary)'
                                    }}>
                                        Hasło (opcjonalnie)
                                    </label>
                                    <Input
                                        type="text"
                                        value={formData.passwd}
                                        onChange={(e) => setFormData(prev => ({ ...prev, passwd: e.target.value }))}
                                        placeholder="np. wygenerowane"
                                        disabled={loading}
                                    />
                                </div>

                                <div>
                                    <label style={{
                                        display: 'block',
                                        marginBottom: 'var(--spacing-1)',
                                        fontSize: 'var(--font-size-sm)',
                                        fontWeight: 'var(--font-weight-medium)',
                                        color: 'var(--color-text-primary)'
                                    }}>
                                        Status węzła
                                    </label>
                                    <select
                                        value={formData.access}
                                        onChange={(e) => setFormData(prev => ({ ...prev, access: Number(e.target.value) as 0 | 1 }))}
                                        disabled={loading}
                                        className="form-select"
                                        style={{
                                            border: '1px solid var(--color-border)'
                                        }}
                                    >
                                        <option value={1}>Połączony</option>
                                        <option value={0}>Rozłączony</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={{
                                        display: 'block',
                                        marginBottom: 'var(--spacing-1)',
                                        fontSize: 'var(--font-size-sm)',
                                        fontWeight: 'var(--font-weight-medium)',
                                        color: 'var(--color-text-primary)'
                                    }}>
                                        Ostrzeżenia
                                    </label>
                                    <select
                                        value={formData.warning}
                                        onChange={(e) => setFormData(prev => ({ ...prev, warning: Number(e.target.value) as 0 | 1 }))}
                                        disabled={loading}
                                        className="form-select"
                                        style={{
                                            border: '1px solid var(--color-border)'
                                        }}
                                    >
                                        <option value={0}>Wyłączone</option>
                                        <option value={1}>Włączone</option>
                                    </select>
                                </div>
                            </div>
                        </CollapsibleSection>
                    </div>

                    <div style={{
                        display: 'flex',
                        gap: 'var(--spacing-3)',
                        marginTop: 'var(--spacing-6)'
                    }}>
                        <Button
                            variant="secondary"
                            onClick={prevStep}
                            block
                            disabled={loading}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 'var(--spacing-2)'
                            }}
                        >
                            <FaArrowLeft />
                            <span>Wstecz</span>
                        </Button>
                        <Button
                            variant="ghost"
                            onClick={skipStep}
                            block
                            disabled={loading}
                        >
                            Pomiń
                        </Button>
                        <Button
                            variant="success"
                            onClick={handleSubmit}
                            block
                            disabled={loading}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 'var(--spacing-2)'
                            }}
                        >
                            <FaCheckCircle />
                            <span>{loading ? 'Zapisywanie...' : 'Zapisz węzeł'}</span>
                        </Button>
                    </div>

                    <label style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--spacing-2)',
                        marginTop: 'var(--spacing-3)',
                        fontSize: 'var(--font-size-sm)',
                        color: 'var(--color-text-secondary)'
                    }}>
                        <input
                            type="checkbox"
                            checked={formData.reuse}
                            onChange={(e) => setFormData(prev => ({ ...prev, reuse: e.target.checked }))}
                            disabled={loading}
                        />
                        Dodaj kolejny węzeł po zapisie
                    </label>
                </div>
            )}
            <IPSelectionModal
                isOpen={isIPModalOpen}
                onClose={() => setIsIPModalOpen(false)}
                networkId={formData.netid}
                onSelect={(ip) => setFormData(prev => ({ ...prev, ipaddr: ip }))}
            />
        </div>
    );
};

export default NodeFormContent;
