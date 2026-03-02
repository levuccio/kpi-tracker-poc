import { useState } from 'react';
import { AppShell, Burger, Group, NavLink, Title, Container } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { IconDashboard } from '@tabler/icons-react';
import { KPIDashboard } from './components/KPIDashboard';
import { KPIDetail } from './components/KPIDetail';

function App() {
  const [opened, { toggle }] = useDisclosure();
  const [currentView, setCurrentView] = useState<'dashboard' | 'entry' | 'detail'>('dashboard');
  const [selectedKpiId, setSelectedKpiId] = useState<string | null>(null);

  const handleSelectKpi = (kpiId: string) => {
    setSelectedKpiId(kpiId);
    setCurrentView('detail');
  };

  const handleNavClick = (view: 'dashboard') => {
    setCurrentView(view);
    if (opened) toggle();
  };

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 250, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md">
          <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
          <Title order={3} c="blue">Vienna Consensus KPI Tracker</Title>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="md">
        <NavLink
          label="KPI Dashboard"
          leftSection={<IconDashboard size="1rem" stroke={1.5} />}
          active={currentView === 'dashboard'}
          onClick={() => handleNavClick('dashboard')}
        />
      </AppShell.Navbar>

      <AppShell.Main>
        <Container size="xl" py="xl">
          {currentView === 'dashboard' && <KPIDashboard onSelectKpi={handleSelectKpi} />}
          {currentView === 'detail' && selectedKpiId && (
            <KPIDetail kpiId={selectedKpiId} onBack={() => setCurrentView('dashboard')} />
          )}
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}

export default App;
