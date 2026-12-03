import { useEffect, useRef, useState } from 'react'
import { components, edges, flows, type ComponentId, type EdgeId, type Point } from './architecture'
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

export default function App() {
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

  return <main>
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
  </main>
}
