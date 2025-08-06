import { useState } from "react";

export default function TestSimple() {
  const [count, setCount] = useState(0);

  return (
    <div style={{ padding: '20px', backgroundColor: 'red', color: 'white' }}>
      <h1>Test Simple Component</h1>
      <p>If you see this, React is working!</p>
      <button onClick={() => setCount(count + 1)}>
        Count: {count}
      </button>
    </div>
  );
}