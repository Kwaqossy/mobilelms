import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';

const ClientAddWizard: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingLoc, setLoadingLoc] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    lastname: '',
    type: 0, // 0 - Osoba, 1 - Firma
    taxid: '',
    ssn: '',
    address: {
      street: '',
      house: '',
      flat: '',
      city: '',
      zip: '',
      state: ''
    },
    phone: '',
    email: ''
  });

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const updateAddress = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      address: { ...prev.address, [field]: value }
    }));
  };

  const handleLocate = () => {
    if (!navigator.geolocation) {
        alert('Geolokalizacja niedostępna');
        return;
    }
    setLoadingLoc(true);
    navigator.geolocation.getCurrentPosition(async (pos) => {
        try {
            const { latitude, longitude } = pos.coords;
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
            const data = await res.json();
            if (data.address) {
                setFormData(prev => ({
                    ...prev,
                    address: {
                        ...prev.address,
                        city: data.address.city || data.address.town || data.address.village || prev.address.city,
                        street: data.address.road || prev.address.street,
                        house: data.address.house_number || prev.address.house,
                        zip: data.address.postcode || prev.address.zip
                    }
                }));
            }
        } catch (e) {
            console.error(e);
            alert('Nie udało się pobrać adresu');
        } finally {
            setLoadingLoc(false);
        }
    }, (err) => {
        console.error(err);
        setLoadingLoc(false);
        alert('Błąd geolokalizacji');
    });
  };

  const handleSubmit = async () => {
      setLoading(true);
      try {
          const res = await api.createClient(formData);
          alert('Klient dodany pomyślnie!');
          navigate(`/clients/${res.id}`);
      } catch (err) {
          console.error(err);
          alert('Błąd podczas dodawania klienta');
      } finally {
          setLoading(false);
      }
  };

  const nextStep = () => setStep(prev => prev + 1);
  const prevStep = () => setStep(prev => prev - 1);

  return (
    <div className="container mt-3 mb-5">
      <h3 className="mb-4">Nowy Klient</h3>
      
      <div className="progress mb-4">
        <div className="progress-bar" role="progressbar" style={{ width: `${(step / 4) * 100}%` }}>
             Krok {step} z 4
        </div>
      </div>

      {step === 1 && (
        <div className="card p-3">
            <h5>Dane podstawowe</h5>
            <div className="mb-3">
                <label className="form-label">Typ klienta</label>
                <select 
                    className="form-select" 
                    value={formData.type} 
                    onChange={e => updateField('type', Number(e.target.value))}
                >
                    <option value={0}>Osoba prywatna</option>
                    <option value={1}>Firma</option>
                </select>
            </div>
            <div className="mb-3">
                <label className="form-label">Imię (lub Nazwa)</label>
                <input 
                    type="text" className="form-control" 
                    value={formData.name} onChange={e => updateField('name', e.target.value)} 
                />
            </div>
            <div className="mb-3">
                <label className="form-label">Nazwisko</label>
                <input 
                    type="text" className="form-control" 
                    value={formData.lastname} onChange={e => updateField('lastname', e.target.value)} 
                    disabled={formData.type === 1}
                />
            </div>
            {formData.type === 1 && (
                <div className="mb-3">
                    <label className="form-label">NIP</label>
                    <input 
                        type="text" className="form-control" 
                        value={formData.taxid} onChange={e => updateField('taxid', e.target.value)} 
                    />
                </div>
            )}
             {formData.type === 0 && (
                <div className="mb-3">
                    <label className="form-label">PESEL</label>
                    <input 
                        type="text" className="form-control" 
                        value={formData.ssn} onChange={e => updateField('ssn', e.target.value)} 
                    />
                </div>
            )}
            <button className="btn btn-primary w-100 mt-3" onClick={nextStep}>Dalej</button>
        </div>
      )}

      {step === 2 && (
        <div className="card p-3">
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0">Adres</h5>
                <button className="btn btn-sm btn-outline-primary" onClick={handleLocate} disabled={loadingLoc}>
                    {loadingLoc ? 'Szukam...' : '📍 Lokalizuj'}
                </button>
            </div>
            
            <div className="row">
                <div className="col-8 mb-3">
                    <label className="form-label">Ulica</label>
                    <input type="text" className="form-control" value={formData.address.street} onChange={e => updateAddress('street', e.target.value)} />
                </div>
                <div className="col-4 mb-3">
                    <label className="form-label">Nr domu</label>
                    <input type="text" className="form-control" value={formData.address.house} onChange={e => updateAddress('house', e.target.value)} />
                </div>
            </div>
            <div className="row">
                <div className="col-4 mb-3">
                    <label className="form-label">Nr lokalu</label>
                    <input type="text" className="form-control" value={formData.address.flat} onChange={e => updateAddress('flat', e.target.value)} />
                </div>
                 <div className="col-8 mb-3">
                    <label className="form-label">Kod pocztowy</label>
                    <input type="text" className="form-control" value={formData.address.zip} onChange={e => updateAddress('zip', e.target.value)} />
                </div>
            </div>
            <div className="mb-3">
                <label className="form-label">Miasto</label>
                <input type="text" className="form-control" value={formData.address.city} onChange={e => updateAddress('city', e.target.value)} />
            </div>
            
            <div className="d-flex gap-2 mt-3">
                <button className="btn btn-secondary w-50" onClick={prevStep}>Wstecz</button>
                <button className="btn btn-primary w-50" onClick={nextStep}>Dalej</button>
            </div>
        </div>
      )}

      {step === 3 && (
        <div className="card p-3">
            <h5>Kontakt</h5>
             <div className="mb-3">
                <label className="form-label">Telefon</label>
                <input 
                    type="tel" className="form-control" 
                    value={formData.phone} onChange={e => updateField('phone', e.target.value)} 
                />
            </div>
            <div className="mb-3">
                <label className="form-label">Email</label>
                <input 
                    type="email" className="form-control" 
                    value={formData.email} onChange={e => updateField('email', e.target.value)} 
                />
            </div>
            <div className="d-flex gap-2 mt-3">
                <button className="btn btn-secondary w-50" onClick={prevStep}>Wstecz</button>
                <button className="btn btn-primary w-50" onClick={nextStep}>Dalej</button>
            </div>
        </div>
      )}

      {step === 4 && (
        <div className="card p-3">
            <h5>Podsumowanie</h5>
            <ul className="list-group list-group-flush mb-3">
                <li className="list-group-item"><strong>Klient:</strong> {formData.name} {formData.lastname}</li>
                <li className="list-group-item"><strong>Adres:</strong> {formData.address.street} {formData.address.house}, {formData.address.city}</li>
                <li className="list-group-item"><strong>Tel:</strong> {formData.phone}</li>
                <li className="list-group-item"><strong>Email:</strong> {formData.email}</li>
            </ul>
            
             <div className="d-flex gap-2 mt-3">
                <button className="btn btn-secondary w-50" onClick={prevStep}>Wstecz</button>
                <button className="btn btn-success w-50" onClick={handleSubmit} disabled={loading}>
                    {loading ? 'Zapisywanie...' : 'Zapisz Klienta'}
                </button>
            </div>
        </div>
      )}
    </div>
  );
};

export default ClientAddWizard;

