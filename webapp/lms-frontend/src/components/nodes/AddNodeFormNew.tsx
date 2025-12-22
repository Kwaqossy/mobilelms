import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import NodeFormContent from './NodeFormContent';

const AddNodeFormNew: React.FC = () => {
  const { id: clientId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  if (!clientId) {
    return <div>Błąd: Brak ID klienta</div>;
  }

  return (
    <NodeFormContent
      clientId={clientId}
      onSuccess={() => navigate(`/clients/${clientId}`)}
      onCancel={() => navigate(`/clients/${clientId}`)}
    />
  );
};

export default AddNodeFormNew;
