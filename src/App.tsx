import React from "react";
import "./App.css";
import TimeDriftDetector from "./components/TimeDriftDetector";

const App: React.FC = () => {
  return (
    <div className="App">
      <TimeDriftDetector />
    </div>
  );
};

export default App;
