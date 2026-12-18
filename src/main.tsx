import { createRoot } from 'react-dom/client'
import { App } from './App'
import 'maplibre-gl/dist/maplibre-gl.css'
import 'katex/dist/katex.min.css'
import './styles.css'

createRoot(document.getElementById('root')!).render(<App />)

