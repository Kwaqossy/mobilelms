import React, { useState, useEffect } from 'react';
import { Card, CardBody, Button } from '../ui';
import { api } from '../../services/api';
import { X, Check } from 'lucide-react';
import type { Tariff, TariffsResponse, CreateAssignmentData } from '../../types/assignments';
import { BILLING_PERIODS, PERIOD_NAMES, formatSpeed } from '../../types/assignments';

interface AssignmentAddModalProps {
  customerId: number;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (assignmentId: number) => void;
}

const AssignmentAddModal: React.FC<AssignmentAddModalProps> = ({
  customerId,
  isOpen,
  onClose,
  onSuccess
}) => {
  const [tariffs, setTariffs] = useState<Tariff[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedTariffId, setSelectedTariffId] = useState<number | null>(null);
  const [period, setPeriod] = useState<number>(BILLING_PERIODS.MONTHLY);

  useEffect(() => {
    if (!isOpen) return;

    const fetchTariffs = async () => {
      setLoading(true);
      setError(null);
      try {
        const data: TariffsResponse = await api.getTariffs();
        setTariffs(data.tariffs || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Błąd pobierania taryf');
      } finally {
        setLoading(false);
      }
    };

    fetchTariffs();
    setSelectedTariffId(null);
    setPeriod(BILLING_PERIODS.MONTHLY);
    setError(null);
  }, [isOpen]);

  const selectedTariff = tariffs.find(t => t.id === selectedTariffId);

  const handleSubmit = async () => {
    if (!selectedTariffId) {
      setError('Wybierz taryfę');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const data: CreateAssignmentData = {
        tariffid: selectedTariffId,
        period,
        at: 0,
        datefrom: 0,
        taxid: selectedTariff?.taxid || 1,
        invoice: 0,
        settlement: 0,
        suspended: 0,
      };

      const result = await api.createAssignment(customerId, data as unknown as Record<string, unknown>);

      if (result.success) {
        onSuccess(result.assignment_id);
        onClose();
      } else {
        setError('Nie udało się dodać zobowiązania');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd dodawania zobowiązania');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: 'var(--spacing-4)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '500px',
          maxHeight: '80vh',
          backgroundColor: 'var(--color-surface)',
          borderRadius: 'var(--border-radius-xl)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
        }}
      >
        {/* Header - Compact */}
        <div
          style={{
            padding: 'var(--spacing-4)',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexShrink: 0,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: '600' }}>
            Dodaj zobowiązanie
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} style={{ padding: 'var(--spacing-2)' }}>
            <X size={20} />
          </Button>
        </div>

        {/* Content - Scrollable */}
        <div style={{ flex: 1, overflow: 'auto', padding: 'var(--spacing-4)' }}>
          {error && (
            <div
              style={{
                padding: 'var(--spacing-3)',
                marginBottom: 'var(--spacing-4)',
                backgroundColor: 'var(--color-error-surface)',
                color: 'var(--color-error)',
                borderRadius: 'var(--border-radius-md)',
                fontSize: 'var(--font-size-sm)',
              }}
            >
              {error}
            </div>
          )}

          {/* Tariff Select - Simple */}
          <div style={{ marginBottom: 'var(--spacing-4)' }}>
            <label style={{
              display: 'block',
              marginBottom: 'var(--spacing-2)',
              fontSize: 'var(--font-size-sm)',
              fontWeight: '600',
              color: 'var(--color-text-primary)',
            }}>
              Taryfa
            </label>

            {loading ? (
              <div style={{ padding: 'var(--spacing-6)', textAlign: 'center' }}>
                <div className="spinner"></div>
              </div>
            ) : (
              <select
                className="form-select"
                value={selectedTariffId || ''}
                onChange={(e) => setSelectedTariffId(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: 'var(--spacing-3)',
                  fontSize: 'var(--font-size-base)',
                  borderRadius: 'var(--border-radius-md)',
                  border: '2px solid var(--color-border)',
                  backgroundColor: 'var(--color-surface)',
                }}
              >
                <option value="">Wybierz taryfę...</option>
                {tariffs.map((tariff) => (
                  <option key={tariff.id} value={tariff.id}>
                    {tariff.name} - {tariff.value.toFixed(2)} {tariff.currency}
                    {tariff.type === 1 && tariff.downrate > 0
                      ? ` (${formatSpeed(tariff.downrate)})`
                      : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Period Select */}
          <div style={{ marginBottom: 'var(--spacing-4)' }}>
            <label style={{
              display: 'block',
              marginBottom: 'var(--spacing-2)',
              fontSize: 'var(--font-size-sm)',
              fontWeight: '600',
              color: 'var(--color-text-primary)',
            }}>
              Okres rozliczeniowy
            </label>
            <select
              className="form-select"
              value={period}
              onChange={(e) => setPeriod(Number(e.target.value))}
              style={{
                width: '100%',
                padding: 'var(--spacing-3)',
                fontSize: 'var(--font-size-base)',
                borderRadius: 'var(--border-radius-md)',
                border: '2px solid var(--color-border)',
                backgroundColor: 'var(--color-surface)',
              }}
            >
              {Object.entries(PERIOD_NAMES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label.charAt(0).toUpperCase() + label.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Summary - Visible when tariff selected */}
          {selectedTariff && (
            <Card style={{
              backgroundColor: 'var(--color-primary-surface)',
              borderColor: 'var(--color-primary)',
              border: '2px solid'
            }}>
              <CardBody style={{ padding: 'var(--spacing-3)' }}>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-1)', textTransform: 'uppercase', fontWeight: '600' }}>
                  Podsumowanie
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'var(--spacing-1)' }}>
                  <div>
                    <div style={{ fontWeight: '600', color: 'var(--color-text-primary)', fontSize: 'var(--font-size-base)' }}>
                      {selectedTariff.name}
                    </div>
                    <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                      Płatność {PERIOD_NAMES[period]}
                    </div>
                  </div>
                  <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 'bold', color: 'var(--color-primary)' }}>
                    {selectedTariff.value.toFixed(2)} zł
                  </div>
                </div>
              </CardBody>
            </Card>
          )}
        </div>

        {/* Footer - Sticky, always visible */}
        <div
          style={{
            padding: 'var(--spacing-4)',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            gap: 'var(--spacing-3)',
            backgroundColor: 'var(--color-surface)',
            flexShrink: 0,
          }}
        >
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={submitting}
            style={{ flex: 1, padding: 'var(--spacing-3)' }}
          >
            Anuluj
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={!selectedTariffId || submitting}
            style={{
              flex: 2,
              padding: 'var(--spacing-3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 'var(--spacing-2)'
            }}
          >
            {submitting ? (
              <>
                <span className="spinner spinner-sm"></span>
                Dodawanie...
              </>
            ) : (
              <>
                <Check size={18} />
                Zapisz
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AssignmentAddModal;
