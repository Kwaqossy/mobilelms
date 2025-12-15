import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import BarcodeScanner from '../scanner/BarcodeScanner';

interface NodeDetail {
  id: number;
  name: string;
  ipaddr: string;
  mac: string;
  latitude?: number;
  longitude?: number;
}

const NodeDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [node, setNode] = useState<NodeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  
  const [formData, setFormData] = useState({
      name: '',
      ip_address: '',
      mac_address: '',
      latitude: 0,
      longitude: 0
  });

  useEffect(() => {
    if (id) loadNode(id);
  }, [id]);

  const loadNode = async (nodeId: string) => {
    setLoading(true);
    try {
      const data = await api.getNode(nodeId);
      setNode(data);
      setFormData({
          name: data.name,
          ip_address: data.ipaddr,
          mac_address: data.mac,
          latitude: data.latitude || 0,
          longitude: data.longitude || 0
      });
    } catch (err) {
      console.error(err);
      alert('Nie udało się pobrać danych węzła');
      navigate('/nodes');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
      if (!id) return;
      setSaving(true);
      try {
          await api.updateNode(id, formData);
          setEditMode(false);
          loadNode(id); // Reload
          alert('Zapisano zmiany');
      } catch (err) {
          console.error(err);
          alert('Błąd zapisu');
      } finally {
          setSaving(false);
      }
  };

  const handleLocate = () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(pos => {
          setFormData(prev => ({
              ...prev,
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude
          }));
      });
  };

  if (loading) return <div className="text-center mt-5"><div className="spinner-border" /></div>;
  if (!node) return <div>Brak danych</div>;

  return (
    <div className="container mt-3">
        <div className="d-flex justify-content-between align-items-center mb-3">
            <h3>Węzeł: {node.name}</h3>
            <button 
                className={`btn ${editMode ? 'btn-secondary' : 'btn-primary'}`}
                onClick={() => setEditMode(!editMode)}
            >
                {editMode ? 'Anuluj' : 'Edytuj'}
            </button>
        </div>

        <div className="card p-3">
            <div className="mb-3">
                <label className="form-label">Nazwa</label>
                <input 
                    type="text" className="form-control" 
                    value={editMode ? formData.name : node.name}
                    disabled={!editMode}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                />
            </div>
            <div className="mb-3">
                <label className="form-label">IP Adres</label>
                <input 
                    type="text" className="form-control" 
                    value={editMode ? formData.ip_address : node.ipaddr}
                    disabled={!editMode}
                    onChange={e => setFormData({...formData, ip_address: e.target.value})}
                />
            </div>
            <div className="mb-3">
                <label className="form-label">MAC Adres</label>
                <div className="input-group">
                    <input 
                        type="text" className="form-control" 
                        value={editMode ? formData.mac_address : node.mac}
                        disabled={!editMode}
                        onChange={e => setFormData({...formData, mac_address: e.target.value})}
                    />
                    {editMode && (
                        <button className="btn btn-outline-secondary" type="button" onClick={() => setShowScanner(true)}>
                            📷 Skanuj
                        </button>
                    )}
                </div>
            </div>
            
            <div className="mb-3">
                <label className="form-label">Lokalizacja GPS</label>
                <div className="input-group">
                    <input 
                        type="text" className="form-control" 
                        value={`${editMode ? formData.latitude : (node.latitude || 0)}, ${editMode ? formData.longitude : (node.longitude || 0)}`}
                        disabled
                    />
                    {editMode && (
                        <button className="btn btn-outline-secondary" type="button" onClick={handleLocate}>
                            📍 Pobierz z GPS
                        </button>
                    )}
                </div>
            </div>
            
             {editMode && (
                <button className="btn btn-success w-100 mt-3" onClick={handleSave} disabled={saving}>
                    {saving ? 'Zapisywanie...' : 'Zapisz zmiany'}
                </button>
            )}
        </div>
        
        <div className="mt-3">
            <a 
                href={`https://www.google.com/maps/search/?api=1&query=${node.latitude},${node.longitude}`} 
                target="_blank" 
                rel="noreferrer"
                className={`btn btn-outline-primary w-100 ${(!node.latitude || !node.longitude) ? 'disabled' : ''}`}
            >
                Pokaż na mapie
            </a>
        </div>

        {showScanner && (
            <div className="modal show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
                <div className="modal-dialog">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h5 className="modal-title">Zeskanuj kod MAC</h5>
                            <button type="button" className="btn-close" onClick={() => setShowScanner(false)}></button>
                        </div>
                        <div className="modal-body">
                            <BarcodeScanner onScan={(text) => {
                                setFormData(prev => ({...prev, mac_address: text}));
                                setShowScanner(false);
                            }} />
                        </div>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default NodeDetail;
