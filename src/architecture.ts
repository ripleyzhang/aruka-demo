import board from './assets/ESP32-S3-BOX.jpeg'
import dht from './assets/DHT11.png'
import tof from './assets/VL53L5X.png'
import camera from './assets/camera.png'
import driver from './assets/TB6612FNG.png'
import chassis from './assets/robot_car.png'
import mount from './assets/CameraPlatform.png'

export const components = {
  mic: { name: 'Microphone', icon: '🎙', x: 122, y: 47, image: board, detail: 'The onboard microphone supplies audio for local command recognition.' },
  speaker: { name: 'Speaker', icon: '◖))', x: 122, y: 124, image: board, detail: 'The onboard speaker plays prerecorded WAV prompts and reminders.' },
  dht: { name: 'DHT11', icon: '🌡', x: 122, y: 201, image: dht, detail: 'Measures temperature and relative humidity for the Robot Monitor.' },
  tof: { name: 'VL53L5CX', icon: '▦', x: 122, y: 278, image: tof, detail: 'Supplies multizone range data for local obstacle checks in all Explore stages.' },
  camera: { name: 'Logitech C270', icon: '▣', x: 122, y: 355, image: camera, detail: 'Provides USB/UVC frames for Stage 2 object recognition and Stage 3 person approach.' },
  lcd: { name: 'LCD', icon: '▤', x: 122, y: 432, image: board, detail: 'Displays Explore status and object labels and confidence. The local touchscreen starts and exits Explore.' },
  esp: { name: 'ESP32-S3-BOX-3', icon: '▦', x: 464, y: 240, image: board, detail: 'Runs speech recognition, sensor sampling, image processing and the Mode Manager. Sends device requests through a serialized HTTPS worker.' },
  web: { name: 'Aruka Website', icon: '▣', x: 790, y: 67, detail: 'Manages tasks, rewards and reminders. Robot Monitor shows telemetry and is the planned interface for Stage 2 remote controls.' },
  api: { name: 'Device API', icon: '⇄', x: 790, y: 240, detail: 'Authenticates device requests and handles task updates, reminder delivery and telemetry uploads. Stage 2 uses this authenticated path for motion intents and reported outcomes.' },
  db: { name: 'Supabase', icon: '◫', x: 790, y: 391, detail: 'Stores tasks, points, reminder commands and telemetry. Transactions keep related changes consistent.' },
  mount: { name: 'Pan–tilt mount', icon: '↕', x: 122, y: 524, image: mount, detail: 'Intended to orient the camera. Integration and mounting are pending.', pending: true },
  motor: { name: 'TB6612FNG', icon: '⚙', x: 464, y: 524, image: driver, detail: 'The H-bridge motor driver is part of the planned chassis integration.', pending: true },
  car: { name: '4WD chassis', icon: '▰', x: 790, y: 524, image: chassis, detail: 'The four-motor chassis awaits motion and obstacle-stop integration.', pending: true },
} satisfies Record<string, { name: string; icon: string; x: number; y: number; detail: string; image?: string; pending?: boolean }>

export type ComponentId = keyof typeof components
export type Point = [number, number]
type Edge = { from: ComponentId; to: ComponentId; label: string; points: Point[]; labelAt: Point; pending?: boolean }

export const edges = {
  mic: { from: 'mic', to: 'esp', label: 'I²S', points: [[208, 47], [297, 47], [353, 206]], labelAt: [252, 47] },
  audio: { from: 'esp', to: 'speaker', label: 'I²S', points: [[353, 220], [296, 124], [208, 124]], labelAt: [252, 124] },
  sample: { from: 'dht', to: 'esp', label: 'Single-wire GPIO', points: [[208, 201], [272, 201], [353, 233]], labelAt: [269, 194] },
  range: { from: 'tof', to: 'esp', label: 'I²C', points: [[208, 278], [288, 278], [353, 246]], labelAt: [252, 278] },
  capture: { from: 'camera', to: 'esp', label: 'USB / UVC', points: [[208, 355], [286, 355], [353, 259]], labelAt: [254, 355] },
  display: { from: 'esp', to: 'lcd', label: 'SPI', points: [[353, 273], [282, 432], [208, 432]], labelAt: [248, 432] },
  device: { from: 'esp', to: 'api', label: 'HTTPS over Wi-Fi', points: [[575, 240], [704, 240]], labelAt: [639, 240] },
  web: { from: 'web', to: 'api', label: 'HTTPS', points: [[790, 95], [790, 212]], labelAt: [790, 151] },
  db: { from: 'api', to: 'db', label: 'HTTPS · REST/RPC', points: [[790, 268], [790, 363]], labelAt: [790, 315] },
  motor: { from: 'esp', to: 'motor', label: 'PWM + GPIO', points: [[464, 296], [464, 496]], labelAt: [464, 400], pending: true },
  mount: { from: 'esp', to: 'mount', label: 'Servo control · TBD', points: [[423, 296], [335, 524], [208, 524]], labelAt: [274, 524], pending: true },
  drive: { from: 'motor', to: 'car', label: 'Motor outputs', points: [[550, 524], [704, 524]], labelAt: [627, 524], pending: true },
} satisfies Record<string, Edge>

export type EdgeId = keyof typeof edges
type Step = { text: string; edge?: EdgeId; reverse?: boolean; node?: ComponentId; pending?: boolean }
type Flow = { name: string; status: string; evidence?: string; steps: Step[] }

export const flows: Flow[] = [
  { name: 'Voice Task', status: 'Task workflow', steps: [
    { node: 'esp', text: 'Touch Voice. The device starts the speech resources on demand.' },
    { edge: 'device', reverse: true, text: 'The device fetches the first pending task in website-defined order within each priority category. It displays the task and plays the prompt.' },
    { edge: 'mic', text: 'Speech enters the device through the onboard microphone.' },
    { node: 'esp', text: 'The ESP32 recognizes “COMPLETE TASK” locally with MultiNet6.' },
    { edge: 'device', text: 'The device submits the task completion over HTTPS.' },
    { edge: 'db', text: 'The backend persists the completed task and updates points.' },
    { edge: 'device', reverse: true, text: 'The device shows the confirmed result and stays on the same task. GRANT WISH uses the same backend path for atomic reward redemption and point debit.' },
    { edge: 'web', reverse: true, text: 'The website reads the updated task and displays its new state.' },
  ] },
  { name: 'Audio Reminder', status: 'Scheduled audio workflow', steps: [
    { edge: 'web', text: 'The user sets a reminder time on the Aruka website.' },
    { edge: 'db', text: 'The backend saves the reminder schedule in Supabase.' },
    { edge: 'device', text: 'At each synchronized hour boundary, the ESP32 checks whether a pending task has an eligible reminder.' },
    { edge: 'device', reverse: true, text: 'The API returns the reminder. The device obtains a playback grant.' },
    { edge: 'audio', text: 'In AUDIO_ONLY mode, the ESP32 displays the reminder context and plays a local WAV with speech recognition off.' },
    { edge: 'device', text: 'After the playback attempt, the device reports the actual result.' },
    { edge: 'db', text: 'The backend records the terminal outcome.' },
  ] },
  { name: 'Monitor', status: 'Environmental telemetry', steps: [
    { edge: 'sample', text: 'Once per hour, the device collects and validates a DHT11 temperature and humidity reading.' },
    { edge: 'device', text: 'The ESP32 uploads the measurement and its sample timestamp.' },
    { edge: 'db', text: 'Supabase stores the telemetry sample.' },
    { edge: 'web', reverse: true, text: 'Robot Monitor shows the latest measurement, its timestamp and freshness, plus temperature and humidity history.' },
    { edge: 'device', text: 'Device status uses the same authenticated path to report Wi-Fi state, acquired IP address and last seen.' },
  ] },
  { name: 'Stage 1 · Obstacle Stop', status: 'Explore · target design', evidence: 'Stationary ToF bench evidence is available. Integrated obstacle stopping is pending.', steps: [
    { node: 'esp', text: 'Touch Explore. Start stopped and admit only ToF and motor control. Require valid ranging and motor readiness before permitting motion.' },
    { edge: 'range', text: 'Check relevant VL53L5CX zones. A nearby obstacle or invalid or stale ranging blocks motion locally.' },
    { edge: 'motor', text: 'A fresh, bounded motion intent can drive at low speed while local sensing permits it.' },
    { edge: 'drive', text: 'An obstacle, sensor fault or touch Exit stops the chassis locally. Resuming after an obstacle requires fresh intent and clear sensing.' },
    { node: 'esp', text: 'Show the ready, stopped or fault state on the LCD. Exit releases the resources and returns to IDLE.' },
  ] },
  { name: 'Stage 2 · Remote & Vision', status: 'Explore · target design', evidence: 'Vision has a standalone bench build. Remote driving and integrated Explore verification are pending.', steps: [
    { edge: 'web', pending: true, text: 'Robot Monitor enables Forward, Backward, Left, Right and Stop only while the active Explore session reports fresh remote availability.' },
    { edge: 'device', reverse: true, pending: true, text: 'The authenticated path delivers a fresh command for this device and Explore session, with bounded duration.' },
    { edge: 'range', text: 'Stage 1 ToF safety remains active. Stop, touch Exit, unsafe sensing or loss of control override driving commands.' },
    { edge: 'motor', text: 'The local motion controller applies an eligible intent or stops the chassis independently of HTTPS and inference.' },
    { edge: 'device', pending: true, text: 'The device reports actual motion, stopped or fault status to the backend.' },
    { edge: 'web', reverse: true, pending: true, text: 'Robot Monitor displays the reported outcome.' },
    { edge: 'capture', text: 'In the same delivery stage, the C270 provides real frames over USB/UVC for lightweight on-device object detection.' },
    { edge: 'display', text: 'The LCD shows detected classes and confidence. Safe coexistence with remote control may require a controlled submode or reduced inference rate.' },
  ] },
  { name: 'Stage 3 · Person Approach', status: 'Explore · target design', evidence: 'Vision and ToF have standalone bench builds. Pan–tilt tracking and chassis approach are pending.', steps: [
    { edge: 'capture', text: 'A fresh touch-activated Explore session permits one bounded approach. While stopped, detect a person with the C270.' },
    { node: 'esp', text: 'Select the highest-confidence valid person and retain that target throughout the attempt.' },
    { edge: 'mount', text: 'Use image position to adjust pan and tilt within verified limits. Camera alignment alone does not establish a clear path.' },
    { edge: 'range', text: 'Keep Stage 1 obstacle checks active. Establish target distance separately with validated association or a conservative stop policy.' },
    { edge: 'motor', text: 'One local motion owner commands a bounded low-speed approach toward the target.' },
    { edge: 'drive', text: 'Stop at the validated stand-off distance or sooner on obstacles, target loss, stale inference, ranging failure or touch Exit.' },
    { node: 'esp', text: 'Remain stopped after the attempt ends. Another approach requires Exit and fresh local Explore activation.' },
  ] },
]
