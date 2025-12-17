import React from 'react';
import { FlappyBirdGame } from './components/FlappyBirdGame';

const App: React.FC = () => {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-900 overflow-hidden">
      <div className="relative shadow-2xl rounded-lg overflow-hidden border-4 border-gray-800">
        <FlappyBirdGame />
      </div>
    </div>
  );
};

export default App;