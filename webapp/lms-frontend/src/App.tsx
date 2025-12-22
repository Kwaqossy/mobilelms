import { Routes, Route } from 'react-router-dom';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import ClientsList from './components/ClientsList';
import ClientDetail from './components/ClientDetail';
import AddNodeForm from './components/AddNodeForm';
import AppShell from './components/layout/AppShell';

import TicketList from './components/tickets/TicketList';
import TicketDetail from './components/tickets/TicketDetail';
import TicketCreateForm from './components/tickets/TicketCreateForm';

import ClientAddWizard from './components/clients/ClientAddWizard';

import NodeList from './components/nodes/NodeList';
import NodeDetail from './components/nodes/NodeDetail';
import AddNodeFormNew from './components/nodes/AddNodeFormNew';
import NodeAddWizard from './components/nodes/NodeAddWizard';
import MapView from './components/maps/MapView';

import CustomerEdit from './components/CustomerEdit';
import TimetableList from './components/timetable/TimetableList';
import EventDetail from './components/timetable/EventDetail';
import EventForm from './components/timetable/EventForm';
import Settings from './components/Settings';

function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Dashboard />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/clients" element={<ClientsList />} />
        <Route path="/clients/add" element={<ClientAddWizard />} />
        <Route path="/clients/:id" element={<ClientDetail />} />
        <Route path="/clients/:id/edit" element={<CustomerEdit />} />
        <Route path="/clients/:id/add-node" element={<AddNodeFormNew />} />
        <Route path="/clients/:id/add-node-old" element={<AddNodeForm />} />
        <Route path="/tickets" element={<TicketList />} />
        <Route path="/tickets/create" element={<TicketCreateForm />} />
        <Route path="/tickets/:id" element={<TicketDetail />} />
        <Route path="/timetable" element={<TimetableList />} />
        <Route path="/timetable/new" element={<EventForm />} />
        <Route path="/timetable/:id" element={<EventDetail />} />
        <Route path="/timetable/:id/edit" element={<EventForm />} />
        <Route path="/nodes" element={<NodeList />} />
        <Route path="/nodes/add" element={<NodeAddWizard />} />
        <Route path="/nodes/:id" element={<NodeDetail />} />
        <Route path="/map" element={<MapView />} />
      </Route>
    </Routes>
  );
}

export default App;
