import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../../services/api';
import { Card, CardBody, CardHeader, Button, Badge, Input } from '../ui';
import BarcodeScanner from '../scanner/BarcodeScanner';
import {
  FaServer, FaPlug, FaBell, FaTrash, FaSave, FaTimes,
  FaEdit, FaMapMarkerAlt, FaCamera, FaPlus, FaArrowLeft,
  FaUser, FaCircle, FaNetworkWired
} from 'react-icons/fa';

interface NodeData {
  id: number;
  name: string;
  ipaddr: string;
  mac: string;
  macs: string[];
  ownerid: number;
  owner: string;
  latitude?: number;
  longitude?: number;
  access: 0 | 1;
  warning: 0 | 1;
  lastonline: number;
  info?: string;
  netid?: number;
  network_name?: string;
}

const NodeDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [node, setNode] = useState<NodeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [showScanner, setShowScanner] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [availableIPs, setAvailableIPs] = useState<string[]>([]);
  const [firstFreeLoading, setFirstFreeLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    ipaddr: '',
    macs: [''] as string[],
    latitude: 0,
    longitude: 0,
    info: ''
  });

  useEffect(() => {
    if (id) loadNode(id);
  }, [id]);

  const loadNode = async (nodeId: string) => {
    setLoading(true);
    try {
      const data = await api.getNode(nodeId);
      // Normalize numeric types from API
      if (data.latitude) data.latitude = parseFloat(String(data.latitude));
      if (data.longitude) data.longitude = parseFloat(String(data.longitude));

      setNode(data);
      setFormData({
        name: data.name || '',
        ipaddr: data.ipaddr || '',
        macs: data.macs && data.macs.length > 0 ? data.macs : [data.mac || ''],
        latitude: data.latitude ? parseFloat(String(data.latitude)) : 0,
        longitude: data.longitude ? parseFloat(String(data.longitude)) : 0,
        info: data.info || ''
      });
    } catch (err) {
      console.error(err);
      alert('Nie udało się pobrać danych węzła');
      navigate('/nodes');
    } finally {
      setLoading(false);
    }
  };

  // Load available IPs when entering edit mode
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (editMode && node?.netid) {
        setFirstFreeLoading(true);
        try {
          const result = await api.getSuggestedIps(node.netid);
          if (result?.ips) {
            setAvailableIPs(result.ips);
          }
        } catch (err) {
          console.error('Error fetching suggested IPs:', err);
        } finally {
          setFirstFreeLoading(false);
        }
      }
    };

    if (editMode) {
      fetchSuggestions();
    }
  }, [editMode, node?.netid]);

  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      // Filter out empty MACs
      const macsToSave = formData.macs.filter(mac => mac.trim() !== '');
      // API expects 'ip_address' not 'ipaddr'
      const { ipaddr, ...rest } = formData;
      await api.updateNode(id, {
        ...rest,
        ip_address: ipaddr,
        macs: macsToSave
      });
      setEditMode(false);
      await loadNode(id);
    } catch (err: unknown) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Błąd zapisu');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAccess = async () => {
    if (!id || !node) return;
    setActionLoading(true);
    try {
      const result = await api.toggleNodeAccess(id);
      setNode({ ...node, access: result.access });
    } catch (err) {
      console.error('Error toggling access:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleWarning = async () => {
    if (!id || !node) return;
    setActionLoading(true);
    try {
      const result = await api.toggleNodeWarning(id);
      setNode({ ...node, warning: result.warning });
    } catch (err) {
      console.error('Error toggling warning:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !node) return;
    setActionLoading(true);
    try {
      const result = await api.deleteNode(id);
      if (result.success) {
        navigate(result.customer_id ? `/clients/${result.customer_id}` : '/nodes');
      }
    } catch (err: unknown) {
      console.error('Error deleting node:', err);
      alert(err instanceof Error ? err.message : 'Nie udało się usunąć węzła');
    } finally {
      setActionLoading(false);
      setDeleteConfirm(false);
    }
  };

  const handleLocate = () => {
    if (!navigator.geolocation) {
      alert('Geolokalizacja nie jest wspierana');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        setFormData(prev => ({
          ...prev,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude
        }));
      },
      err => {
        console.error(err);
        alert('Nie udało się pobrać lokalizacji');
      }
    );
  };

  const addMac = () => {
    setFormData(prev => ({
      ...prev,
      macs: [...prev.macs, '']
    }));
  };

  const removeMac = (index: number) => {
    if (formData.macs.length <= 1) return;
    setFormData(prev => ({
      ...prev,
      macs: prev.macs.filter((_, i) => i !== index)
    }));
  };

  const updateMac = (index: number, value: string) => {
    // Format MAC address as user types
    const cleaned = value.replace(/[^a-fA-F0-9]/g, '').toUpperCase();
    let formatted = '';
    for (let i = 0; i < cleaned.length && i < 12; i++) {
      if (i > 0 && i % 2 === 0) formatted += ':';
      formatted += cleaned[i];
    }
    setFormData(prev => ({
      ...prev,
      macs: prev.macs.map((mac, i) => i === index ? formatted : mac)
    }));
  };

  const getOnlineStatus = (lastonline: number): 'online' | 'offline' | 'never' => {
    if (!lastonline || lastonline === 0) return 'never';
    const now = Math.floor(Date.now() / 1000);
    const diff = now - lastonline;
    return diff < 900 ? 'online' : 'offline';
  };

  const formatLastOnline = (timestamp: number): string => {
    if (!timestamp || timestamp === 0) return 'Nigdy';
    const date = new Date(timestamp * 1000);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 15) return 'Online teraz';
    if (minutes < 60) return `${minutes} min temu`;
    if (hours < 24) return `${hours} godz. temu`;
    if (days < 7) return `${days} dni temu`;
    return date.toLocaleDateString('pl-PL') + ' ' + date.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: 'var(--spacing-12)' }}>
        <div className="spinner spinner-lg"></div>
        <p style={{ marginTop: 'var(--spacing-4)', color: 'var(--color-text-secondary)' }}>
          Ładowanie węzła...
        </p>
      </div>
    );
  }

  if (!node) {
    return (
      <div className="container">
        <div className="empty-state">
          <h3>Komputer nie znaleziony</h3>
          <Button onClick={() => navigate('/nodes')}>Wróć do listy</Button>
        </div>
      </div>
    );
  }

  const onlineStatus = getOnlineStatus(node.lastonline);
  const isConnected = node.access === 1;
  const hasWarning = node.warning === 1;
  const readOnlyLabelStyle: React.CSSProperties = {
    color: 'var(--color-text-secondary)',
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-2)',
    marginBottom: 'var(--spacing-1)'
  };
  const readOnlyValueStyle: React.CSSProperties = {
    padding: 'var(--spacing-2) var(--spacing-3)',
    borderRadius: 'var(--border-radius-md)',
    border: '1px solid var(--color-border)',
    backgroundColor: 'var(--color-surface-variant)',
    color: 'var(--color-text-primary)'
  };
  const readOnlyValueMonoStyle: React.CSSProperties = {
    ...readOnlyValueStyle,
    fontFamily: 'monospace'
  };

  return (
    <div className="container">
      {/* Header */}
      <div style={{ marginBottom: 'var(--spacing-4)' }}>
        <button
          onClick={() => navigate(-1)}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--color-text-secondary)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-2)',
            padding: 0,
            marginBottom: 'var(--spacing-3)'
          }}
        >
          <FaArrowLeft /> Wróć
        </button>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-4)' }}>
          {/* Icon */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: 'var(--border-radius-full)',
                backgroundColor: isConnected ? 'var(--color-success)' : 'var(--color-error)',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px',
              }}
            >
              <FaServer />
            </div>
            <div
              style={{
                position: 'absolute',
                bottom: '2px',
                right: '2px',
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                backgroundColor: onlineStatus === 'online' ? '#22c55e' :
                  onlineStatus === 'offline' ? '#94a3b8' : '#cbd5e1',
                border: '3px solid var(--color-background)',
              }}
              title={onlineStatus === 'online' ? 'Online' : onlineStatus === 'offline' ? 'Offline' : 'Nigdy'}
            />
          </div>

          <div style={{ flex: 1 }}>
            <h1 className="page-title" style={{ marginBottom: 'var(--spacing-1)' }}>
              {node.name}
            </h1>
            <div style={{ display: 'flex', gap: 'var(--spacing-2)', flexWrap: 'wrap', alignItems: 'center' }}>
              <Badge variant={isConnected ? 'success' : 'error'}>
                {isConnected ? 'Podłączony' : 'Odłączony'}
              </Badge>
              {hasWarning && (
                <Badge variant="warning">
                  <span style={{ marginRight: '4px', display: 'inline-flex' }}><FaBell /></span> Notice
                </Badge>
              )}
              <span style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)', display: 'inline-flex', alignItems: 'center' }}>
                <span style={{
                  fontSize: '8px',
                  marginRight: '4px',
                  color: onlineStatus === 'online' ? '#22c55e' : '#94a3b8',
                  display: 'inline-flex'
                }}><FaCircle /></span>
                {formatLastOnline(node.lastonline)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <Card style={{ marginBottom: 'var(--spacing-4)' }}>
        <CardBody>
          <div style={{ display: 'flex', gap: 'var(--spacing-3)', flexWrap: 'wrap' }}>
            <Button
              variant={isConnected ? 'success' : 'error'}
              onClick={handleToggleAccess}
              disabled={actionLoading}
              style={{ flex: 1, minWidth: '140px' }}
            >
              <span style={{ marginRight: '8px', display: 'inline-flex' }}><FaPlug /></span>
              {isConnected ? 'Odłącz' : 'Podłącz'}
            </Button>
            <Button
              variant={hasWarning ? 'secondary' : 'ghost'}
              onClick={handleToggleWarning}
              disabled={actionLoading}
              style={{
                flex: 1,
                minWidth: '140px',
                backgroundColor: hasWarning ? 'var(--color-warning)' : undefined,
                color: hasWarning ? 'white' : undefined
              }}
            >
              <span style={{ marginRight: '8px', display: 'inline-flex' }}><FaBell /></span>
              {hasWarning ? 'Wyłącz Notice' : 'Włącz Notice'}
            </Button>
            {!editMode && (
              <Button variant="primary" onClick={() => setEditMode(true)} style={{ flex: 1, minWidth: '140px' }}>
                <span style={{ marginRight: '8px', display: 'inline-flex' }}><FaEdit /></span> Edytuj
              </Button>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Owner Info */}
      {node.owner && (
        <Card style={{ marginBottom: 'var(--spacing-4)' }}>
          <CardBody>
            <Link
              to={`/clients/${node.ownerid}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-3)',
                textDecoration: 'none',
                color: 'inherit'
              }}
            >
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: 'var(--border-radius-full)',
                  backgroundColor: 'var(--color-primary)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FaUser />
              </div>
              <div>
                <div style={{ fontWeight: 'var(--font-weight-semibold)' }}>{node.owner}</div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                  Właściciel węzła
                </div>
              </div>
            </Link>
          </CardBody>
        </Card>
      )}

      {/* Details Card */}
      <Card style={{ marginBottom: 'var(--spacing-4)' }}>
        <CardHeader>
          <h3 style={{ margin: 0 }}>Szczegóły</h3>
        </CardHeader>
        <CardBody>
          {/* Name */}
          <div style={{ marginBottom: 'var(--spacing-4)' }}>
            {editMode ? (
              <>
                <label style={{ display: 'block', marginBottom: 'var(--spacing-1)', fontWeight: 'var(--font-weight-medium)' }}>
                  Nazwa
                </label>
                <Input
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Nazwa węzła"
                />
              </>
            ) : (
              <>
                <div style={readOnlyLabelStyle}>Nazwa</div>
                <div style={readOnlyValueStyle}>{node.name}</div>
              </>
            )}
          </div>

          {/* IP Address */}
          <div style={{ marginBottom: 'var(--spacing-4)' }}>
            {editMode ? (
              <>
                <label style={{ display: 'flex', alignItems: 'center', marginBottom: 'var(--spacing-1)', fontWeight: 'var(--font-weight-medium)' }}>
                  <span style={{ marginRight: '8px', display: 'inline-flex' }}><FaNetworkWired /></span>
                  Adres IP
                </label>
                <div style={{ position: 'relative' }}>
                  <Input
                    type="text"
                    list="available-ips-edit"
                    value={formData.ipaddr}
                    onChange={e => setFormData({ ...formData, ipaddr: e.target.value })}
                    placeholder="Wybierz z listy lub wpisz adres IP"
                    style={{
                      fontFamily: 'monospace',
                      paddingRight: firstFreeLoading ? 'var(--spacing-12)' : 'var(--spacing-2)'
                    }}
                  />
                  <datalist id="available-ips-edit">
                    {availableIPs.map(ip => (
                      <option key={ip} value={ip} />
                    ))}
                  </datalist>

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
              </>
            ) : (
              <>
                <div style={readOnlyLabelStyle}>
                  <FaNetworkWired />
                  Adres IP
                </div>
                <div style={node.ipaddr ? readOnlyValueMonoStyle : { ...readOnlyValueMonoStyle, color: 'var(--color-text-secondary)' }}>
                  {node.ipaddr || 'Brak IP'}
                </div>
              </>
            )}
          </div>

          {/* MAC Addresses */}
          <div style={{ marginBottom: 'var(--spacing-4)' }}>
            {editMode ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
                <label style={{ display: 'block', marginBottom: 'var(--spacing-1)', fontWeight: 'var(--font-weight-medium)' }}>
                  Adresy MAC
                </label>
                {formData.macs.map((mac, index) => (
                  <div key={index} style={{ display: 'flex', gap: 'var(--spacing-2)', alignItems: 'center' }}>
                    <Input
                      type="text"
                      value={mac}
                      onChange={e => updateMac(index, e.target.value)}
                      placeholder="AA:BB:CC:DD:EE:FF"
                      style={{ flex: 1, fontFamily: 'monospace' }}
                      maxLength={17}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowScanner(index)}
                      title="Skanuj kod"
                    >
                      <FaCamera />
                    </Button>
                    {formData.macs.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeMac(index)}
                        title="Usuń MAC"
                        style={{ color: 'var(--color-error)' }}
                      >
                        <FaTrash />
                      </Button>
                    )}
                  </div>
                ))}
                <Button variant="ghost" size="sm" onClick={addMac} style={{ alignSelf: 'flex-start' }}>
                  <span style={{ marginRight: '4px', display: 'inline-flex' }}><FaPlus /></span> Dodaj MAC
                </Button>
              </div>
            ) : (
              <>
                <div style={readOnlyLabelStyle}>
                  Adresy MAC
                  {node.macs && node.macs.length > 1 && (
                    <span style={{ fontWeight: 'normal', color: 'var(--color-text-secondary)', marginLeft: '4px' }}>
                      ({node.macs.length} adresów)
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
                  {(node.macs && node.macs.length > 0 ? node.macs : [node.mac]).filter(Boolean).map((mac, index) => (
                    <div key={index} style={readOnlyValueMonoStyle}>
                      {mac}
                    </div>
                  ))}
                  {(!node.macs || node.macs.length === 0) && !node.mac && (
                    <div style={{ ...readOnlyValueMonoStyle, color: 'var(--color-text-secondary)' }}>
                      Brak adresu MAC
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Network */}
          {node.network_name && (
            <div style={{ marginBottom: 'var(--spacing-4)' }}>
              {editMode ? (
                <>
                  <label style={{ display: 'block', marginBottom: 'var(--spacing-1)', fontWeight: 'var(--font-weight-medium)' }}>
                    Sieć
                  </label>
                  <div style={{ color: 'var(--color-text-primary)' }}>{node.network_name}</div>
                </>
              ) : (
                <>
                  <div style={readOnlyLabelStyle}>Sieć</div>
                  <div style={readOnlyValueStyle}>{node.network_name}</div>
                </>
              )}
            </div>
          )}

          {/* GPS Location */}
          <div style={{ marginBottom: 'var(--spacing-4)' }}>
            {editMode ? (
              <>
                <label style={{ display: 'flex', alignItems: 'center', marginBottom: 'var(--spacing-1)', fontWeight: 'var(--font-weight-medium)' }}>
                  <span style={{ marginRight: '8px', display: 'inline-flex' }}><FaMapMarkerAlt /></span>
                  Lokalizacja GPS
                </label>
                <div style={{ display: 'flex', gap: 'var(--spacing-2)', alignItems: 'center' }}>
                  <Input
                    type="text"
                    value={formData.latitude && formData.longitude ? `${formData.latitude.toFixed(6)}, ${formData.longitude.toFixed(6)}` : 'Brak lokalizacji'}
                    disabled
                    style={{ flex: 1 }}
                  />
                  <Button variant="ghost" onClick={handleLocate} title="Pobierz z GPS">
                    <FaMapMarkerAlt />
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div style={readOnlyLabelStyle}>
                  <FaMapMarkerAlt />
                  Lokalizacja GPS
                </div>
                <div style={readOnlyValueStyle}>
                  {node.latitude && node.longitude ? (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${node.latitude},${node.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: 'var(--color-primary)' }}
                    >
                      {node.latitude.toFixed(6)}, {node.longitude.toFixed(6)}
                    </a>
                  ) : (
                    <span style={{ color: 'var(--color-text-secondary)' }}>Brak lokalizacji</span>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Notes */}
          <div>
            {editMode ? (
              <>
                <label style={{ display: 'block', marginBottom: 'var(--spacing-1)', fontWeight: 'var(--font-weight-medium)' }}>
                  Notatki
                </label>
                <textarea
                  value={formData.info}
                  onChange={e => setFormData({ ...formData, info: e.target.value })}
                  placeholder="Notatki techniczne..."
                  rows={4}
                  style={{
                    width: '100%',
                    padding: 'var(--spacing-3)',
                    borderRadius: 'var(--border-radius-md)',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-background)',
                    color: 'var(--color-text-primary)',
                    fontFamily: 'inherit',
                    fontSize: 'var(--font-size-base)',
                    resize: 'vertical'
                  }}
                />
              </>
            ) : (
              <>
                <div style={readOnlyLabelStyle}>Notatki</div>
                <div style={{ ...readOnlyValueStyle, color: node.info ? 'var(--color-text-primary)' : 'var(--color-text-secondary)' }}>
                  {node.info || 'Brak notatek'}
                </div>
              </>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Edit Actions */}
      {editMode && (
        <Card style={{ marginBottom: 'var(--spacing-4)' }}>
          <CardBody>
            <div style={{ display: 'flex', gap: 'var(--spacing-3)' }}>
              <Button variant="success" onClick={handleSave} disabled={saving} style={{ flex: 1 }}>
                <span style={{ marginRight: '8px', display: 'inline-flex' }}><FaSave /></span>
                {saving ? 'Zapisywanie...' : 'Zapisz zmiany'}
              </Button>
              <Button variant="ghost" onClick={() => {
                setEditMode(false);
                if (node) {
                  setFormData({
                    name: node.name || '',
                    ipaddr: node.ipaddr || '',
                    macs: node.macs && node.macs.length > 0 ? node.macs : [node.mac || ''],
                    latitude: node.latitude || 0,
                    longitude: node.longitude || 0,
                    info: node.info || ''
                  });
                }
              }}>
                <span style={{ marginRight: '8px', display: 'inline-flex' }}><FaTimes /></span> Anuluj
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Delete Section */}
      <Card style={{ marginBottom: 'var(--spacing-4)', borderColor: 'var(--color-error)' }}>
        <CardHeader style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)' }}>
          <h3 style={{ margin: 0, color: 'var(--color-error)' }}>Strefa niebezpieczna</h3>
        </CardHeader>
        <CardBody>
          {!deleteConfirm ? (
            <Button
              variant="error"
              onClick={() => setDeleteConfirm(true)}
              disabled={actionLoading}
            >
              <span style={{ marginRight: '8px', display: 'inline-flex' }}><FaTrash /></span> Usuń komputer
            </Button>
          ) : (
            <div>
              <p style={{ marginBottom: 'var(--spacing-3)', color: 'var(--color-error)' }}>
                Czy na pewno chcesz usunąć ten komputer? Ta operacja jest nieodwracalna.
              </p>
              <div style={{ display: 'flex', gap: 'var(--spacing-3)' }}>
                <Button
                  variant="error"
                  onClick={handleDelete}
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Usuwanie...' : 'Tak, usuń'}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setDeleteConfirm(false)}
                  disabled={actionLoading}
                >
                  Anuluj
                </Button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Map Link */}
      {node.latitude && node.longitude && (
        <Button
          variant="secondary"
          block
          onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${node.latitude},${node.longitude}`, '_blank')}
        >
          <span style={{ marginRight: '8px', display: 'inline-flex' }}><FaMapMarkerAlt /></span> Pokaż na mapie
        </Button>
      )}

      {/* MAC Scanner Modal */}
      {showScanner !== null && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.8)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'var(--spacing-4)'
          }}
        >
          <Card style={{ width: '100%', maxWidth: '500px', maxHeight: '90vh', overflow: 'auto' }}>
            <CardHeader>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0 }}>Skanuj kod MAC</h3>
                <Button variant="ghost" size="sm" onClick={() => setShowScanner(null)}>
                  <FaTimes />
                </Button>
              </div>
            </CardHeader>
            <CardBody>
              <BarcodeScanner
                onScan={(text) => {
                  updateMac(showScanner, text);
                  setShowScanner(null);
                }}
              />
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
};

export default NodeDetail;
