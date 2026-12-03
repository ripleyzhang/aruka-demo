import { useEffect, useRef, useState } from 'react'
import { components, edges, flows, type ComponentId, type EdgeId, type Point } from './architecture'
import prototypePhoto from './assets/aruka-prototype.webp'
import './App.css'

const width = 920
const height = 575
const edgeList = Object.entries(edges) as [EdgeId, (typeof edges)[EdgeId]][]
const componentList = Object.entries(components) as [ComponentId, (typeof components)[ComponentId]][]
const position = (x: number, y: number) => ({ left: `${x / width * 100}%`, top: `${y / height * 100}%` })

function drawArrow(context: CanvasRenderingContext2D, from: Point, to: Point) {
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0])
  context.beginPath()
  context.moveTo(to[0], to[1])
  for (const side of [-1, 1]) {
    const wing = angle + side * Math.PI / 5
    context.lineTo(to[0] - Math.cos(wing) * 9, to[1] - Math.sin(wing) * 9)
    context.lineTo(to[0], to[1])
  }
  context.stroke()
}

function Connections({ active, reverse, focused, pending }: { active?: EdgeId; reverse?: boolean; focused: boolean; pending?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    context.setTransform(2, 0, 0, 2, 0, 0)
    context.clearRect(0, 0, width, height)
    for (const [id, edge] of edgeList) {
      const selected = active === id
      const points = selected && reverse ? [...edge.points].reverse() : edge.points
      context.strokeStyle = selected ? '#a03d24' : focused ? '#a7b1ba' : '#536e7f'
      context.lineWidth = selected ? 3 : 1.5
      context.setLineDash(('pending' in edge || (selected && pending)) ? [6, 5] : [])
      context.beginPath()
      points.forEach(([x, y], index) => index === 0 ? context.moveTo(x, y) : context.lineTo(x, y))
      context.stroke()
      context.setLineDash([])
      drawArrow(context, points[points.length - 2], points[points.length - 1])
      if (!focused && (id === 'device' || id === 'web' || id === 'db')) drawArrow(context, points[1], points[0])
    }
  }, [active, reverse, focused, pending])
  return <>
    <canvas ref={canvas} width={width * 2} height={height * 2} aria-hidden="true" />
    {edgeList.map(([id, { label, labelAt }]) =>
      <span key={id} className={id === active ? 'edge-label active' : 'edge-label'} style={position(...labelAt)}>{label}</span>
    )}
  </>
}

const features = [
  {
    name: 'Robot Monitor',
    description: 'Check hourly temperature and humidity readings and view the robot’s connection status on the web.',
  },
  {
    name: 'Voice, Task & Reward',
    description: 'Schedule reminders from the website and hear them on Aruka. Use voice commands to complete tasks, earn points, and redeem rewards.',
  },
  {
    name: 'Vision & Motion (Explore)',
    description: 'Use a camera to detect objects and a distance sensor to detect obstacles. Planned motion features include browser controls and person following.',
  },
]

function Intro() {
  return <>
    <div className="intro-hero">
      <div>
        <p className="brand">Aruka</p>
        <h1>A robot pet that reminds me</h1>
        <section className="intro-motivation" aria-labelledby="motivation-heading">
          <h2 id="motivation-heading">Motivation</h2>
          <h3>A physical reminder and companion</h3>
          <p>I wanted a reminder I could hear in the room and a robot pet I could interact with through sound, vision, and movement. The website lets me manage reminders from anywhere.</p>
          <h3>Exploring the ESP32-S3-BOX-3</h3>
          <p>I wanted to see how far one board could go by combining its touchscreen, microphone, speaker, and Wi-Fi with external sensors, a camera, and motors.</p>
        </section>
      </div>
      <figure className="intro-board">
        <img src={prototypePhoto} alt="Aruka’s four-wheel chassis, camera, sensors, and ESP32-S3-BOX-3 on a workbench" width="1600" height="1200" />
        <figcaption>Aruka prototype hardware</figcaption>
      </figure>
    </div>

    <section className="intro-features" aria-labelledby="features-heading">
      <h2 id="features-heading">What Aruka is designed to do</h2>
      <ul>
        {features.map(({ name, description }) =>
          <li key={name}>
            <h3>{name}</h3>
            <p>{description}</p>
          </li>
        )}
      </ul>
    </section>
  </>
}

function Architecture() {
  const [flow, setFlow] = useState<number | null>(null)
  const [stepIndex, setStepIndex] = useState(0)
  const [selection, setSelection] = useState<ComponentId>('esp')
  const activeFlow = flow === null ? undefined : flows[flow]
  const step = activeFlow?.steps[stepIndex]
  const edge = step?.edge ? edges[step.edge] : undefined
  const component = components[selection]

  function selectFlow(index: number | null) {
    setFlow(index)
    setStepIndex(0)
    setSelection('esp')
  }

  return <>
    <header className="page-header">
      <p className="brand">Aruka</p>
      <h1>System Architecture</h1>
    </header>
    <nav className="flow-picker" aria-label="Data paths">
      <button aria-pressed={flow === null} onClick={() => selectFlow(null)}>Overview</button>
      {flows.map(({ name }, i) =>
        <button key={name} aria-pressed={flow === i} onClick={() => selectFlow(i)}>{name}</button>
      )}
    </nav>

    <div className="architecture">
      <section className="diagram-panel" aria-label="System topology">
        <div className="diagram-scroll">
          <div className="diagram">
            <Connections active={step?.edge} reverse={step?.reverse} focused={!!activeFlow} pending={step?.pending} />
            {componentList.map(([id, item]) =>
              <button
                key={id}
                className={`component ${id === 'esp' ? 'board ' : ''}${'pending' in item ? 'pending ' : ''}${step?.node === id || edge?.from === id || edge?.to === id ? 'in-path' : ''}`}
                aria-pressed={selection === id}
                style={position(item.x, item.y)}
                onClick={() => setSelection(id)}
              >
                <span className="component-icon" aria-hidden="true">{item.icon}</span>
                <span>{item.name}</span>
              </button>
            )}
          </div>
        </div>
        <div className="legend"><span>Existing connection</span><span>Planned path</span></div>
      </section>

      <aside className="side-panel" aria-label="Path and component details">
        {activeFlow && step && <section className="step-panel" aria-label="Current step">
          <div className="step-summary" aria-live="polite">
            <p className="eyebrow">{activeFlow.status}</p>
            <h2>{activeFlow.name}</h2>
            {activeFlow.evidence && <p><strong>Current evidence:</strong> {activeFlow.evidence}</p>}
            <p>{step.text}</p>
          </div>
          <div className="step-controls">
            <button disabled={stepIndex === 0} onClick={() => setStepIndex(stepIndex - 1)}>Back</button>
            <span>{stepIndex + 1} / {activeFlow.steps.length}</span>
            <button disabled={stepIndex + 1 === activeFlow.steps.length} onClick={() => setStepIndex(stepIndex + 1)}>Next step</button>
          </div>
        </section>}
        <section className="detail" aria-live="polite">
          <h2>{component.name}</h2>
          {'image' in component && <img src={component.image} alt={['mic', 'speaker', 'lcd'].includes(selection) ? 'ESP32-S3-BOX-3 with onboard peripherals' : component.name} />}
          <p>{component.detail}</p>
        </section>
      </aside>
    </div>
  </>
}

function Methods() {
  return <>
    <header className="page-header">
      <p className="brand">Aruka</p>
      <h1>Methods</h1>
    </header>

    <div className="methods-grid">
      <section className="method-card">
        <h2>Memory-aware state machine</h2>
        <p>The Mode Manager keeps the touchscreen and Wi-Fi available in Idle. It starts one heavy mode at a time.</p>
        <ol className="method-steps">
          <li><strong>Activate</strong> and allocate only what the selected mode needs.</li>
          <li><strong>Run</strong> Voice, reminder playback, or Explore.</li>
          <li><strong>Release</strong> the mode’s resources before returning to Idle.</li>
        </ol>
        <p className="method-check">Repeat start and exit on the ESP32 and check that memory recovers.</p>
      </section>

      <section className="method-card">
        <h2>Serialized HTTPS worker</h2>
        <p>One FreeRTOS worker handles HTTPS requests one at a time. This avoids overlapping TLS memory peaks and keeps network waits off the touch UI.</p>
        <ol className="method-steps">
          <li><strong>Queue</strong> task actions, reminder checks, and sensor uploads.</li>
          <li><strong>Send</strong> one authenticated request to the Device API.</li>
          <li><strong>Report</strong> the response or timeout to the firmware.</li>
        </ol>
        <p className="method-check">Check the robot’s response against the state shown on the website.</p>
      </section>

      <section className="method-card">
        <h2>Staged hardware testing</h2>
        <p>Test each device on the bench, then combine components only after the measurements and resource use are understood.</p>
        <ol className="method-steps">
          <li><strong>Verify ranging</strong> with real ToF distance readings.</li>
          <li><strong>Test vision</strong> with the robot stationary using C270 frames.</li>
          <li><strong>Integrate motion next</strong> and verify local stopping before adding browser control.</li>
        </ol>
        <p className="method-check">Use serial logs and observations from the physical hardware as evidence.</p>
      </section>
    </div>
  </>
}

function Challenges() {
  return <>
    <header className="page-header">
      <p className="brand">Aruka</p>
      <h1>Challenges &amp; Next Steps</h1>
    </header>

    <div className="challenges-grid">
      <section className="method-card" aria-labelledby="challenges-heading">
        <h2 id="challenges-heading">Challenges</h2>
        <dl className="challenge-list">
          <div>
            <dt>ESP32 memory pressure</dt>
            <dd>Speech recognition, camera buffers, inference, and HTTPS all compete for limited RAM. Aruka loads heavy features on demand and checks available memory during startup and cleanup.</dd>
          </div>
          <div>
            <dt>Vision startup and the first frame</dt>
            <dd>Explore could show “Waiting for first detection” before the screen went black and the session exited. With the robot stationary, check that the C270 delivers a usable frame, that it decodes and appears on the LCD, and that inference returns a result.</dd>
          </div>
          <div>
            <dt>Shipping delays changed the plan</dt>
            <dd>The wheel-leg kit never arrived, so I switched to a four-wheel robot car. The parts for the car’s motion system arrived only yesterday, leaving time for separate ToF and camera tests before the demo.</dd>
          </div>
          <div>
            <dt>Hardware compatibility</dt>
            <dd>I came into the project without a hardware background. Assembly meant checking exact part models, connector and mounting fit, and power requirements as I went.</dd>
          </div>
        </dl>
      </section>

      <section className="method-card" aria-labelledby="next-steps-heading">
        <h2 id="next-steps-heading">Next Steps</h2>
        <ol className="method-steps challenge-steps">
          <li>
            <h3>Finish bench checks</h3>
            <p>Confirm repeatable first-frame capture, LCD preview, and inference. Verify ToF readings while stationary, then test motor direction and stopping with the wheels raised.</p>
          </li>
          <li>
            <h3>Integrate ToF with the chassis</h3>
            <p>Mount the ToF sensor at the front. Verify local obstacle stopping in supervised low-speed tests and measure stopping distance before adding browser control.</p>
          </li>
          <li>
            <h3>Complete assembly and run an end-to-end test</h3>
            <p>Mount the hardware, secure power and wiring, and verify that motion, ranging, and vision work together on the assembled robot.</p>
          </li>
        </ol>
      </section>
    </div>
  </>
}

const pages = [
  { hash: '#intro', label: 'Intro', View: Intro },
  { hash: '#architecture', label: 'Architecture', View: Architecture },
  { hash: '#methods', label: 'Methods', View: Methods },
  { hash: '#challenges', label: 'Challenges & Next Steps', View: Challenges },
] as const

export default function App() {
  const [hash, setHash] = useState(() => window.location.hash)

  useEffect(() => {
    const updatePage = () => setHash(window.location.hash)
    window.addEventListener('hashchange', updatePage)
    return () => window.removeEventListener('hashchange', updatePage)
  }, [])

  const page = pages.find((item) => item.hash === hash) ?? pages[0]
  const View = page.View

  return <main>
    <nav className="presentation-nav" aria-label="Presentation">
      {pages.map((item) => (
        <a key={item.hash} href={item.hash} aria-current={page === item ? 'page' : undefined}>{item.label}</a>
      ))}
    </nav>
    <View />
  </main>
}
