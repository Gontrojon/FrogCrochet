import { createRoot } from 'react-dom/client'

function App() {
  return (
    <main>
      <h1>FrogCrochet 🐸</h1>
      <p>Diseña y teje amigurumis. En construcción.</p>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<App />)
