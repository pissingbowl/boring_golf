// HARD FALLBACK - bypasses everything to prove render works
export default function App() {
  console.log("RENDER: <App />");
  return (
    <div style={{ padding: 40, fontSize: 32, background: '#0f0', color: '#000' }}>
      APP MOUNTED - If you see this, React render works
    </div>
  );
}