import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Play,
  RotateCcw,
  CheckCircle2,
  SlidersHorizontal,
  ShieldCheck,
  Server,
  Network,
  Layers,
  Terminal,
  Code2,
  ShieldAlert,
} from 'lucide-react';
import { useSkillPath } from '../context/SkillPathContext';
import { SUBJECT_META } from '../data/curriculum';
import {
  CameraPreset,
  CyberSimulationState,
  Interactive3DCanvas,
  NetworkSimulationState,
  PythonSimulationState,
  RackBladeState,
  Scene3DMode,
} from '../three/Interactive3DCanvas';

interface NetworkNodeInfo {
  id: string;
  name: string;
  layer: string;
  summary: string;
}

const NETWORK_NODE_INFO: Record<string, NetworkNodeInfo> = {
  'net-workstation': {
    id: 'net-workstation',
    name: 'Client Workstation',
    layer: 'Host · 192.168.10.25/24',
    summary: 'Originates HTTPS request packets toward the remote Cloud Server.',
  },
  'net-switch': {
    id: 'net-switch',
    name: 'Layer-2 Managed Switch',
    layer: 'Data Link · VLAN 10',
    summary: 'Forwards Ethernet frames by MAC address table. Needs VLAN 10 trunk enabled.',
  },
  'net-router': {
    id: 'net-router',
    name: 'Core Gateway Router',
    layer: 'Network Layer · 192.168.10.1',
    summary: 'Routes IPv4 packets from LAN subnet 192.168.10.0/24 toward the perimeter firewall.',
  },
  'net-firewall': {
    id: 'net-firewall',
    name: 'Perimeter Firewall',
    layer: 'Security Policy · TCP/443',
    summary: 'Inspects stateful ingress rules. Currently blocks TCP/443 until rule is allowed.',
  },
  'net-cloud': {
    id: 'net-cloud',
    name: 'Cloud Application Server',
    layer: 'Destination · 10.20.4.80',
    summary: 'Target cloud endpoint waiting for verified end-to-end TCP/443 packet delivery.',
  },
};

interface LinuxNodeInfo {
  id: string;
  title: string;
  path: string;
  command: string;
  issue: string;
  fixedSummary: string;
  fixLabel: string;
}

const LINUX_NODES: LinuxNodeInfo[] = [
  {
    id: 'linux-secrets',
    title: 'API Secrets Config',
    path: '/etc/app/secrets.conf',
    command: 'chmod 0600 /etc/app/secrets.conf',
    issue: 'World-writable mode 0777 exposes credentials to every local user.',
    fixedSummary: 'Mode 0600 active — restricted strictly to service owner read/write.',
    fixLabel: 'Apply chmod 0600',
  },
  {
    id: 'linux-deploy',
    title: 'Deployment Script',
    path: '/var/www/deploy.sh',
    command: 'chmod 0750 /var/www/deploy.sh',
    issue: 'Missing execute bit (+x) blocks automated release hook execution.',
    fixedSummary: 'Mode 0750 active — executable by owner and deploy group only.',
    fixLabel: 'Apply chmod 0750 +x',
  },
  {
    id: 'linux-shadow',
    title: 'Password Hash File',
    path: '/etc/shadow',
    command: 'chown root:shadow /etc/shadow && chmod 0640 /etc/shadow',
    issue: 'Over-permissive mode 0666 allows unprivileged hash inspection.',
    fixedSummary: 'Mode 0640 enforced — root write and shadow group read-only.',
    fixLabel: 'Apply chmod 0640',
  },
  {
    id: 'linux-service',
    title: 'Nginx Systemd Daemon',
    path: 'systemd · nginx.service',
    command: 'systemctl enable --now nginx',
    issue: 'Unit is inactive (dead) and disabled on system boot.',
    fixedSummary: 'Active (running) and enabled cleanly under systemd.',
    fixLabel: 'Enable & Start Service',
  },
];

interface PythonStageInfo {
  id: string;
  key?: 'dictFixed' | 'fileFixed' | 'tryFixed';
  name: string;
  codeHint: string;
  issue: string;
  fixedSummary: string;
  fixLabel?: string;
}

const PYTHON_STAGES: PythonStageInfo[] = [
  {
    id: 'py-source',
    name: 'AST Source Entrypoint',
    codeHint: 'def run_pipeline(config: dict):',
    issue: 'Dispatches runtime payload through Python execution stages.',
    fixedSummary: 'Dispatches runtime payload through Python execution stages.',
  },
  {
    id: 'py-dict',
    key: 'dictFixed',
    name: 'Dictionary Lookup Stage',
    codeHint: 'port = config.get("port", 8080)',
    issue: 'Direct config["port"] indexing raises KeyError when key is absent.',
    fixedSummary: 'Safe config.get("port", 8080) fallback avoids KeyError.',
    fixLabel: 'Use config.get()',
  },
  {
    id: 'py-file',
    key: 'fileFixed',
    name: 'File Context Manager Vault',
    codeHint: 'with open("audit.log", "a", encoding="utf-8") as f:',
    issue: 'Bare open() without close() leaks OS file descriptors on failure.',
    fixedSummary: 'Context manager guarantees deterministic file closure.',
    fixLabel: 'Wrap with open()',
  },
  {
    id: 'py-tryexcept',
    key: 'tryFixed',
    name: 'Exception Guard Arch',
    codeHint: 'try: validate(payload) except ValueError as err:',
    issue: 'Unhandled ValueError crashes the background automation worker.',
    fixedSummary: 'try/except guard catches malformed input cleanly.',
    fixLabel: 'Add try/except Guard',
  },
];

interface CyberLayerInfo {
  id: string;
  key?: 'wafHardened' | 'pkiHardened' | 'mfaHardened';
  name: string;
  control: string;
  issue: string;
  fixedSummary: string;
  fixLabel?: string;
}

const CYBER_LAYERS: CyberLayerInfo[] = [
  {
    id: 'cyber-probe',
    name: 'External Threat Probe',
    control: 'Red-Team Simulator · SQLi / MITM / Brute Force',
    issue: 'Launches simulated attack payloads toward the Core Database Vault.',
    fixedSummary: 'Launches simulated attack payloads toward the Core Database Vault.',
  },
  {
    id: 'cyber-waf',
    key: 'wafHardened',
    name: 'WAF SQLi Filter Gate',
    control: 'Prepared Statements · Parameterized Queries',
    issue: 'Unsanitized string queries allow SQL injection payload bypass.',
    fixedSummary: 'Parameterized SQL filter neutralizes injection signatures.',
    fixLabel: 'Enable Parameterized Queries',
  },
  {
    id: 'cyber-pki',
    key: 'pkiHardened',
    name: 'PKI & TLS 1.3 Gate',
    control: 'TLS 1.3 Strict · Certificate Pinning',
    issue: 'Legacy TLS 1.0 fallback exposes session tokens to MITM downgrade.',
    fixedSummary: 'Strict TLS 1.3 pinning encrypts and authenticates transport.',
    fixLabel: 'Enforce TLS 1.3 Pinning',
  },
  {
    id: 'cyber-mfa',
    key: 'mfaHardened',
    name: 'Identity MFA Auth Gate',
    control: 'FIDO2 / TOTP Hardware Factor',
    issue: 'Password-only authentication allows credential stuffing.',
    fixedSummary: 'Hardware TOTP MFA challenge stops stolen credentials.',
    fixLabel: 'Require TOTP MFA',
  },
  {
    id: 'cyber-vault',
    name: 'Core Database Vault',
    control: 'Protected Crown-Jewel Storage',
    issue: 'Protected only by active Zero-Trust perimeter shields upstream.',
    fixedSummary: 'Protected only by active Zero-Trust perimeter shields upstream.',
  },
];

interface RackBladeInfo {
  id: string;
  label: string;
  commandHint: string;
  issue: string;
  fixLabel: string;
  colorHex: number;
  initialHealthy: boolean;
}

const INITIAL_RACK_BLADES: RackBladeInfo[] = [
  {
    id: 'blade-web',
    label: 'U1 · Web Reverse Proxy',
    commandHint: 'nginx -t && systemctl reload nginx',
    issue: 'TLS listener healthy and serving port 443.',
    fixLabel: 'Verified Healthy',
    colorHex: 0x3b82f6,
    initialHealthy: true,
  },
  {
    id: 'blade-python',
    label: 'U2 · Python Automation Worker',
    commandHint: 'systemctl restart worker.service',
    issue: 'Worker daemon exited with code 1 after config update.',
    fixLabel: 'Restart Worker Service',
    colorHex: 0xeab308,
    initialHealthy: false,
  },
  {
    id: 'blade-linux',
    label: 'U3 · Linux Storage Node',
    commandHint: 'chmod 0644 /etc/app/secrets.conf',
    issue: 'Over-permissive chmod 0777 detected on secrets volume.',
    fixLabel: 'Apply chmod 0644 Fix',
    colorHex: 0x10b981,
    initialHealthy: false,
  },
  {
    id: 'blade-iam',
    label: 'U4 · Cloud IAM Security Blade',
    commandHint: 'aws iam detach-user-policy --policy AdminAccess',
    issue: 'Wildcard IAM policy needs scoping to least-privilege read/write.',
    fixLabel: 'Enforce Least Privilege',
    colorHex: 0xf43f5e,
    initialHealthy: false,
  },
];

export const Interactive3DPage: React.FC = () => {
  const { state, toggleAssignment, mark3DLabCompleted, addStudySession } = useSkillPath();
  const isDark = state.settings.theme === 'dark';
  const [labLogToast, setLabLogToast] = useState<string | null>(null);

  const [mode, setMode] = useState<Scene3DMode>('network');
  const [selectedId, setSelectedId] = useState<string | null>('net-switch');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [cameraPresetTrigger, setCameraPresetTrigger] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  // 1. Network lab state
  const [networkState, setNetworkState] = useState<NetworkSimulationState>({
    vlanConfigured: false,
    firewallAllowed: false,
    packetRunId: 0,
  });
  const [packetFeedback, setPacketFeedback] = useState<string>(
    'Click the Switch and Firewall in 3D, fix both rules, then send a test packet.'
  );

  // 2. Linux lab state
  const [linuxNodesState, setLinuxNodesState] = useState<Record<string, boolean>>({
    'linux-secrets': false,
    'linux-deploy': false,
    'linux-shadow': false,
    'linux-service': false,
  });

  // 3. Python lab state
  const [pythonState, setPythonState] = useState<PythonSimulationState>({
    dictFixed: false,
    fileFixed: false,
    tryFixed: false,
    runId: 0,
  });
  const [pythonFeedback, setPythonFeedback] = useState<string>(
    'Inspect the 3 failing Python stages in 3D, patch each one, then run the pipeline.'
  );

  // 4. Cybersecurity lab state
  const [cyberState, setCyberState] = useState<CyberSimulationState>({
    wafHardened: false,
    pkiHardened: false,
    mfaHardened: false,
    probeRunId: 0,
  });
  const [cyberFeedback, setCyberFeedback] = useState<string>(
    'Harden the WAF, PKI, and MFA shield gates in 3D, then launch a pentest probe.'
  );

  // 5. Cloud Rack lab state
  const [explodeAmount, setExplodeAmount] = useState(0.15);
  const [bladeHealth, setBladeHealth] = useState<Record<string, boolean>>({
    'blade-web': true,
    'blade-python': false,
    'blade-linux': false,
    'blade-iam': false,
  });

  // Keyboard shortcut 'H' to toggle bottom control dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleModeChange = (nextMode: Scene3DMode) => {
    setMode(nextMode);
    setCameraPreset('overview');
    setCameraPresetTrigger((n) => n + 1);
    if (nextMode === 'network') {
      setSelectedId('net-switch');
    } else if (nextMode === 'linux') {
      setSelectedId('linux-secrets');
    } else if (nextMode === 'python') {
      setSelectedId('py-dict');
    } else if (nextMode === 'cybersecurity') {
      setSelectedId('cyber-waf');
    } else if (nextMode === 'rack') {
      setSelectedId('blade-linux');
    } else {
      setSelectedId(state.assignments[0]?.id ?? null);
    }
  };

  const handleSelectCamera = (preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraPresetTrigger((n) => n + 1);
  };

  const handlePacketResult = (delivered: boolean) => {
    if (delivered) {
      mark3DLabCompleted('network');
      setPacketFeedback(
        'Packet delivered end-to-end (Workstation -> Switch -> Router -> Firewall -> Cloud Server). Lab verified!'
      );
    } else if (!networkState.vlanConfigured) {
      setPacketFeedback('Packet dropped at Switch: configure VLAN 10 trunk first.');
    } else {
      setPacketFeedback('Packet blocked at Firewall: allow TCP/443 ingress rule first.');
    }
  };

  const handlePythonResult = (passed: boolean, failedAt?: string) => {
    if (passed) {
      mark3DLabCompleted('python');
      setPythonFeedback('Pipeline exited cleanly with code 0 — Python 3D lab verified!');
    } else {
      setPythonFeedback(`Execution halted at ${failedAt ?? 'unfixed stage'}.`);
    }
  };

  const handleCyberResult = (blocked: boolean, blockedBy: string) => {
    if (blocked) {
      mark3DLabCompleted('cybersecurity');
      setCyberFeedback(`Attack neutralized at ${blockedBy}. Cybersecurity 3D lab verified!`);
    } else {
      setCyberFeedback('Alert: Threat probe reached Core DB Vault! Harden at least one shield.');
    }
  };

  const rackBlades: RackBladeState[] = INITIAL_RACK_BLADES.map((b) => ({
    id: b.id,
    label: b.label,
    colorHex: b.colorHex,
    healthy: Boolean(bladeHealth[b.id]),
  }));

  const healthyCount = rackBlades.filter((b) => b.healthy).length;
  const linuxHardenedCount = Object.values(linuxNodesState).filter(Boolean).length;

  useEffect(() => {
    if (linuxHardenedCount === 4) {
      mark3DLabCompleted('linux');
    }
  }, [linuxHardenedCount, mark3DLabCompleted]);

  useEffect(() => {
    if (healthyCount === 4) {
      mark3DLabCompleted('rack');
    }
  }, [healthyCount, mark3DLabCompleted]);
  const pythonFixedCount = [
    pythonState.dictFixed,
    pythonState.fileFixed,
    pythonState.tryFixed,
  ].filter(Boolean).length;
  const cyberShieldsCount = [
    cyberState.wafHardened,
    cyberState.pkiHardened,
    cyberState.mfaHardened,
  ].filter(Boolean).length;

  const selectedNetNode = selectedId ? NETWORK_NODE_INFO[selectedId] : null;
  const selectedLinuxNode = selectedId
    ? LINUX_NODES.find((n) => n.id === selectedId) ?? null
    : null;
  const selectedPyStage = selectedId
    ? PYTHON_STAGES.find((s) => s.id === selectedId) ?? null
    : null;
  const selectedCyberLayer = selectedId
    ? CYBER_LAYERS.find((c) => c.id === selectedId) ?? null
    : null;
  const selectedBlade = selectedId
    ? INITIAL_RACK_BLADES.find((b) => b.id === selectedId) ?? null
    : null;
  const selectedTask = selectedId
    ? state.assignments.find((a) => a.id === selectedId) ?? null
    : null;

  const completedTasksCount = state.assignments.filter((a) => a.completed).length;

  const labTabs: Array<{
    id: Scene3DMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'network', label: 'Networking', icon: Network },
    { id: 'linux', label: 'Linux', icon: Terminal },
    { id: 'python', label: 'Python', icon: Code2 },
    { id: 'cybersecurity', label: 'Cybersecurity', icon: ShieldAlert },
    { id: 'rack', label: 'Cloud Rack', icon: Server },
    { id: 'tasks', label: 'My Tasks', icon: Layers },
  ];

  return (
    <div className="relative h-[calc(100vh-7.5rem)] min-h-[580px] w-full">
      <Interactive3DCanvas
        mode={mode}
        isDark={isDark}
        selectedId={selectedId}
        cameraPreset={cameraPreset}
        cameraPresetTrigger={cameraPresetTrigger}
        explodeAmount={explodeAmount}
        networkState={networkState}
        linuxNodesState={linuxNodesState}
        pythonState={pythonState}
        cyberState={cyberState}
        rackBlades={rackBlades}
        assignments={state.assignments}
        onSelectObject={setSelectedId}
        onPacketResult={handlePacketResult}
        onPythonResult={handlePythonResult}
        onCyberResult={handleCyberResult}
      />

      {/* Minimal Top-Left Scene Badge (No backdrop-filter over WebGL) */}
      <div className="pointer-events-auto absolute top-4 left-4 z-10 max-w-lg rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-[#13161F]/95 px-4 py-3 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
              {mode === 'network' && '3D Packet Routing Topology'}
              {mode === 'linux' && '3D Linux Permissions & Process Vault'}
              {mode === 'python' && '3D Python Execution Pipeline Lab'}
              {mode === 'cybersecurity' && '3D Zero-Trust Defense Perimeter'}
              {mode === 'rack' && '3D Cloud & Linux Server Rack'}
              {mode === 'tasks' && '3D Interactive Assignment Arena'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {mode === 'network' &&
                `Drag to orbit · Click 3D devices · ${
                  networkState.vlanConfigured && networkState.firewallAllowed
                    ? 'Route Ready'
                    : '2 Fixes Pending'
                }`}
              {mode === 'linux' &&
                `Click any 3D spindle node to harden chmod/systemd · ${linuxHardenedCount}/4 Hardened`}
              {mode === 'python' &&
                `Patch unsafe lookup, file handle & exception handling · ${pythonFixedCount}/3 Patched`}
              {mode === 'cybersecurity' &&
                `Activate WAF, TLS 1.3 & MFA shields, then probe · ${cyberShieldsCount}/3 Shields Active`}
              {mode === 'rack' &&
                `Explode rack blades · Click any unit · ${healthyCount}/4 Healthy`}
              {mode === 'tasks' &&
                `Click any 3D pedestal to inspect or complete · ${completedTasksCount}/${state.assignments.length} Done`}
            </p>
          </div>

          {mode !== 'tasks' && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                {state.completed3DLabs.includes(mode)
                  ? 'Verified'
                  : `${state.completed3DLabs.length}/5 Labs`}
              </span>
              {state.completed3DLabs.includes(mode) && (
                <button
                  onClick={() => {
                    const subj =
                      mode === 'network'
                        ? 'networking'
                        : mode === 'linux'
                          ? 'linux'
                          : mode === 'python'
                            ? 'python'
                            : mode === 'cybersecurity'
                              ? 'cybersecurity'
                              : 'cloud';
                    addStudySession({
                      date: new Date().toISOString().slice(0, 10),
                      startedAt: new Date().toISOString(),
                      durationMinutes: 15,
                      subject: subj,
                      courseId: `3d-${mode}`,
                      notes: `Completed 3D Interactive Lab (${mode})`,
                    });
                    setLabLogToast(`Logged +15m (${mode}) to Daily Tracker`);
                  }}
                  className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700 whitespace-nowrap"
                >
                  Log +15m
                </button>
              )}
            </div>
          )}
        </div>
        {labLogToast && (
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">{labLogToast}</p>
        )}
      </div>

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div
        className={`pointer-events-auto absolute left-1/2 -translate-x-1/2 z-10 w-[94%] max-w-[980px] transition-transform duration-300 ${
          dockCollapsed ? 'bottom-0 translate-y-[calc(100%-2.25rem)]' : 'bottom-4 translate-y-0'
        }`}
      >
        <div className="flex justify-center">
          <button
            onClick={() => setDockCollapsed((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-[#13161F]/95 px-3.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Show Controls (H)
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Hide Controls (H)
              </>
            )}
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-[#13161F]/95 p-4 shadow-xl space-y-3">
          {/* Top Dock Row: 6 Subject Lab Tabs + Camera Presets */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0D1017] overflow-x-auto max-w-full">
              {labTabs.map((tab) => {
                const Icon = tab.icon;
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => handleModeChange(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-white dark:bg-[#161922] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {(['overview', 'front', 'top'] as CameraPreset[]).map((preset) => (
                <button
                  key={preset}
                  onClick={() => handleSelectCamera(preset)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize whitespace-nowrap transition-colors ${
                    cameraPreset === preset
                      ? 'bg-violet-600 text-white'
                      : 'border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* 1. Networking Controls */}
          {mode === 'network' && (
            <div className="pt-2.5 border-t border-slate-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  {selectedNetNode
                    ? `${selectedNetNode.name} · ${selectedNetNode.layer}`
                    : 'Select any 3D hardware node above'}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {selectedNetNode ? selectedNetNode.summary : packetFeedback}
                </p>
                <p className="text-[11px] text-blue-600 dark:text-blue-400 mt-0.5">
                  {packetFeedback}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {selectedId === 'net-switch' && (
                  <button
                    onClick={() =>
                      setNetworkState((prev) => ({
                        ...prev,
                        vlanConfigured: !prev.vlanConfigured,
                      }))
                    }
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      networkState.vlanConfigured
                        ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-600 text-white hover:bg-amber-700'
                    }`}
                  >
                    {networkState.vlanConfigured ? 'VLAN 10 Trunk Enabled' : 'Enable VLAN 10 Trunk'}
                  </button>
                )}

                {selectedId === 'net-firewall' && (
                  <button
                    onClick={() =>
                      setNetworkState((prev) => ({
                        ...prev,
                        firewallAllowed: !prev.firewallAllowed,
                      }))
                    }
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      networkState.firewallAllowed
                        ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-600 text-white hover:bg-amber-700'
                    }`}
                  >
                    {networkState.firewallAllowed ? 'TCP/443 Rule Allowed' : 'Allow TCP/443 Rule'}
                  </button>
                )}

                <button
                  onClick={() =>
                    setNetworkState((prev) => ({
                      ...prev,
                      packetRunId: prev.packetRunId + 1,
                    }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-violet-700 whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Send Test Packet
                </button>

                <button
                  onClick={() => {
                    setNetworkState({
                      vlanConfigured: false,
                      firewallAllowed: false,
                      packetRunId: 0,
                    });
                    setPacketFeedback('Lab reset. Enable Switch VLAN 10 and Firewall TCP/443.');
                  }}
                  aria-label="Reset Network Lab"
                  className="p-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* 2. Linux Permissions & Process Vault Controls */}
          {mode === 'linux' && (
            <div className="pt-2.5 border-t border-slate-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {selectedLinuxNode
                      ? `${selectedLinuxNode.title} · ${selectedLinuxNode.path}`
                      : 'Click any 3D Linux vault spindle above'}
                  </span>
                  {selectedLinuxNode && (
                    <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                      {selectedLinuxNode.command}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {selectedLinuxNode
                    ? linuxNodesState[selectedLinuxNode.id]
                      ? selectedLinuxNode.fixedSummary
                      : selectedLinuxNode.issue
                    : 'Inspect all 4 Linux nodes to remediate file permissions and systemd services.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {selectedLinuxNode && (
                  <button
                    onClick={() =>
                      setLinuxNodesState((prev) => ({
                        ...prev,
                        [selectedLinuxNode.id]: !prev[selectedLinuxNode.id],
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                      linuxNodesState[selectedLinuxNode.id]
                        ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {linuxNodesState[selectedLinuxNode.id]
                      ? 'Verified Hardened'
                      : selectedLinuxNode.fixLabel}
                  </button>
                )}

                <button
                  onClick={() =>
                    setLinuxNodesState({
                      'linux-secrets': false,
                      'linux-deploy': false,
                      'linux-shadow': false,
                      'linux-service': false,
                    })
                  }
                  aria-label="Reset Linux Lab"
                  className="p-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* 3. Python Execution Pipeline Controls */}
          {mode === 'python' && (
            <div className="pt-2.5 border-t border-slate-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {selectedPyStage
                      ? selectedPyStage.name
                      : 'Click any 3D Python pipeline stage above'}
                  </span>
                  {selectedPyStage && (
                    <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                      {selectedPyStage.codeHint}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {selectedPyStage
                    ? !selectedPyStage.key || pythonState[selectedPyStage.key]
                      ? selectedPyStage.fixedSummary
                      : selectedPyStage.issue
                    : pythonFeedback}
                </p>
                <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">
                  {pythonFeedback}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {selectedPyStage?.key && selectedPyStage.fixLabel && (
                  <button
                    onClick={() => {
                      const key = selectedPyStage.key!;
                      setPythonState((prev) => ({
                        ...prev,
                        [key]: !prev[key],
                      }));
                    }}
                    className={`rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                      pythonState[selectedPyStage.key]
                        ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-600 text-white hover:bg-amber-700'
                    }`}
                  >
                    {pythonState[selectedPyStage.key]
                      ? 'Patch Applied'
                      : selectedPyStage.fixLabel}
                  </button>
                )}

                <button
                  onClick={() =>
                    setPythonState((prev) => ({
                      ...prev,
                      runId: prev.runId + 1,
                    }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-violet-700 whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Run Pipeline
                </button>

                <button
                  onClick={() => {
                    setPythonState({
                      dictFixed: false,
                      fileFixed: false,
                      tryFixed: false,
                      runId: 0,
                    });
                    setPythonFeedback(
                      'Pipeline reset. Patch Dictionary, File Context, and Try/Except stages.'
                    );
                  }}
                  aria-label="Reset Python Lab"
                  className="p-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* 4. Cybersecurity Defense Perimeter Controls */}
          {mode === 'cybersecurity' && (
            <div className="pt-2.5 border-t border-slate-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {selectedCyberLayer
                      ? `${selectedCyberLayer.name} · ${selectedCyberLayer.control}`
                      : 'Click any 3D security gate above'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {selectedCyberLayer
                    ? !selectedCyberLayer.key || cyberState[selectedCyberLayer.key]
                      ? selectedCyberLayer.fixedSummary
                      : selectedCyberLayer.issue
                    : cyberFeedback}
                </p>
                <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">
                  {cyberFeedback}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {selectedCyberLayer?.key && selectedCyberLayer.fixLabel && (
                  <button
                    onClick={() => {
                      const key = selectedCyberLayer.key!;
                      setCyberState((prev) => ({
                        ...prev,
                        [key]: !prev[key],
                      }));
                    }}
                    className={`rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                      cyberState[selectedCyberLayer.key]
                        ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-600 text-white hover:bg-rose-700'
                    }`}
                  >
                    {cyberState[selectedCyberLayer.key]
                      ? 'Shield Hardened'
                      : selectedCyberLayer.fixLabel}
                  </button>
                )}

                <button
                  onClick={() =>
                    setCyberState((prev) => ({
                      ...prev,
                      probeRunId: prev.probeRunId + 1,
                    }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-violet-700 whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Launch Pentest Probe
                </button>

                <button
                  onClick={() => {
                    setCyberState({
                      wafHardened: false,
                      pkiHardened: false,
                      mfaHardened: false,
                      probeRunId: 0,
                    });
                    setCyberFeedback('Perimeter reset. Harden WAF, TLS 1.3, and MFA shields.');
                  }}
                  aria-label="Reset Cybersecurity Lab"
                  className="p-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* 5. Cloud & Server Rack Controls */}
          {mode === 'rack' && (
            <div className="pt-2.5 border-t border-slate-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    {selectedBlade ? selectedBlade.label : 'Click any 3D blade to inspect'}
                  </span>
                  {selectedBlade && (
                    <span className="text-[11px] font-mono text-violet-600 dark:text-violet-400">
                      {selectedBlade.commandHint}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedBlade
                    ? bladeHealth[selectedBlade.id]
                      ? 'Healthy — verified configuration active.'
                      : selectedBlade.issue
                    : 'Use the exploded-view slider to pull blades out of the chassis.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
                  <span>Explode</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={explodeAmount}
                    onChange={(e) => setExplodeAmount(Number(e.target.value))}
                    className="w-24 accent-violet-600"
                  />
                </label>

                {selectedBlade && !bladeHealth[selectedBlade.id] && (
                  <button
                    onClick={() =>
                      setBladeHealth((prev) => ({
                        ...prev,
                        [selectedBlade.id]: true,
                      }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-700 whitespace-nowrap"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {selectedBlade.fixLabel}
                  </button>
                )}

                <button
                  onClick={() =>
                    setBladeHealth({
                      'blade-web': true,
                      'blade-python': false,
                      'blade-linux': false,
                      'blade-iam': false,
                    })
                  }
                  aria-label="Reset Server Rack Lab"
                  className="p-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* 6. My Tasks in 3D Controls */}
          {mode === 'tasks' && (
            <div className="pt-2.5 border-t border-slate-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0">
                {selectedTask ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {selectedTask.title}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className={SUBJECT_META[selectedTask.subject].accentClass}>
                        {SUBJECT_META[selectedTask.subject].shortLabel}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        Due {selectedTask.deadline}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {selectedTask.description}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Click any glowing 3D task pedestal in the arena to inspect and update its completion status.
                  </p>
                )}
              </div>

              {selectedTask && (
                <button
                  onClick={() => toggleAssignment(selectedTask.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    selectedTask.completed
                      ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'bg-violet-600 text-white hover:bg-violet-700'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {selectedTask.completed ? 'Completed (Reopen)' : 'Mark Task Completed'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
