import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaExclamationTriangle, FaClock, FaServer, FaCalendarAlt } from 'react-icons/fa';
import { Card, CardBody, Badge } from '../ui';

interface UrgentTask {
  type: 'ticket' | 'node' | 'event';
  id: number;
  subject?: string;
  name?: string;
  title?: string;
  deadline?: number;
  begintime?: number;
  eventtype?: number;
  state?: number;
  customername?: string;
}

interface UrgentTasksProps {
  tasks: UrgentTask[];
}

const UrgentTasks: React.FC<UrgentTasksProps> = ({ tasks }) => {
  const navigate = useNavigate();
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const id = setInterval(() => {
      setNow(Math.floor(Date.now() / 1000));
    }, 60000);
    return () => clearInterval(id);
  }, []);

  if (tasks.length === 0) {
    return null;
  }

  const formatDeadline = (deadline: number) => {
    const diff = deadline - now;

    if (diff < 0) {
      return 'Przeterminowane';
    }

    const hours = Math.floor(diff / 3600);
    const minutes = Math.floor((diff % 3600) / 60);

    if (hours > 0) {
      return `Za ${hours}h ${minutes > 0 ? minutes + 'm' : ''}`;
    }
    return `Za ${minutes}m`;
  };

  const formatEventTime = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const getStatusLabel = (state?: number) => {
    if (state === undefined) return null;
    const labels = ['Nowe', 'Otwarte', 'Rozwiązane', 'Odrzucone', 'Zamknięte', 'Weryfikacja'];
    return labels[state] || 'Inne';
  };

  const handleClick = (task: UrgentTask) => {
    if (task.type === 'ticket') {
      navigate(`/tickets/${task.id}`);
    } else if (task.type === 'node') {
      navigate(`/nodes/${task.id}`);
    } else if (task.type === 'event') {
      navigate(`/timetable/${task.id}`);
    }
  };

  return (
    <div style={{ marginBottom: 'var(--spacing-6)' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-2)',
          marginBottom: 'var(--spacing-3)'
        }}
      >
        <div style={{ color: 'var(--color-error)' }}>
          <FaExclamationTriangle />
        </div>
        <h3
          style={{
            fontSize: 'var(--font-size-lg)',
            fontWeight: 'var(--font-weight-semibold)',
            color: 'var(--color-text-primary)',
            margin: 0
          }}
        >
          Pilne zadania ({tasks.length})
        </h3>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
        {tasks.slice(0, 5).map((task) => (
          <Card
            key={`${task.type}-${task.id}`}
            clickable
            onClick={() => handleClick(task)}
          >
            <CardBody style={{ padding: 'var(--spacing-3)' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-3)' }}>
                <div
                  style={{
                    width: ' 40px',
                    height: '40px',
                    borderRadius: 'var(--border-radius-full)',
                    backgroundColor: task.type === 'ticket' ? 'var(--color-warning)' :
                      task.type === 'event' ? 'var(--color-primary)' :
                        'var(--color-error)',
                    color: 'var(--color-text-inverse)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  {task.type === 'ticket' ? <FaClock /> : task.type === 'event' ? <FaCalendarAlt /> : <FaServer />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', marginBottom: 'var(--spacing-1)' }}>
                    <strong style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-primary)' }}>
                      {task.type === 'ticket' ? task.subject : task.type === 'event' ? task.title : task.name}
                    </strong>
                    {task.state !== undefined && (
                      <Badge variant={task.state === 0 ? 'error' : 'warning'}>
                        {getStatusLabel(task.state)}
                      </Badge>
                    )}
                  </div>
                  {task.customername && (
                    <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-1)' }}>
                      {task.customername}
                    </div>
                  )}
                  {task.deadline && (
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-error)', fontWeight: 'var(--font-weight-medium)' }}>
                      {formatDeadline(task.deadline)}
                    </div>
                  )}
                  {task.begintime && (
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-primary)', fontWeight: 'var(--font-weight-medium)' }}>
                      {formatEventTime(task.begintime)}
                    </div>
                  )}
                </div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default UrgentTasks;


