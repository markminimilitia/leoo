import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GAME_HEIGHT, GAME_WIDTH, ASSETS, PHYSICS } from '../constants';
import { GameState, PipeData, AssetMap } from '../types';

export const FlappyBirdGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Game State Refs (for loop performance)
  const birdY = useRef(GAME_HEIGHT / 2);
  const birdVelocity = useRef(0);
  const birdRotation = useRef(0);
  const pipes = useRef<PipeData[]>([]);
  const frameCount = useRef(0);
  const scoreRef = useRef(0);
  const loopRef = useRef<number | null>(null);
  
  // React State (for UI)
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [assetsLoaded, setAssetsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Asset Refs
  const assets = useRef<AssetMap | null>(null);
  const audioFlap = useRef<HTMLAudioElement | null>(null);
  const audioHit = useRef<HTMLAudioElement | null>(null);
  const audioGameOver = useRef<HTMLAudioElement | null>(null);

  // Load Assets
  useEffect(() => {
    let isMounted = true;

    const loadImages = async () => {
      const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        // Standard loading without crossOrigin issues for public assets
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      });

      try {
        const [bird, background, pipe] = await Promise.all([
          loadImage(ASSETS.BIRD),
          loadImage(ASSETS.BACKGROUND),
          loadImage(ASSETS.PIPE),
        ]);

        if (isMounted) {
          assets.current = { bird, background, pipe };
          
          // Initialize Audio
          audioFlap.current = new Audio(ASSETS.SOUND_FLAP);
          audioHit.current = new Audio(ASSETS.SOUND_HIT);
          audioGameOver.current = new Audio(ASSETS.SOUND_GAME_OVER);
          
          // Preload settings
          if (audioFlap.current) { audioFlap.current.volume = 1.0; audioFlap.current.load(); }
          if (audioHit.current) { audioHit.current.volume = 1.0; audioHit.current.load(); }
          if (audioGameOver.current) { audioGameOver.current.volume = 1.0; audioGameOver.current.load(); }

          setAssetsLoaded(true);
        }
      } catch (err: any) {
        if (isMounted) {
          console.error("Asset loading error:", err);
          setError(err.message || "Failed to load assets. Please check the URLs in constants.ts");
        }
      }
    };

    loadImages();

    return () => {
      isMounted = false;
      if (loopRef.current) cancelAnimationFrame(loopRef.current);
    };
  }, []);

  // Initial Render Trigger
  useEffect(() => {
    if (assetsLoaded && gameState === GameState.START) {
      render();
    }
  }, [assetsLoaded, gameState]);

  const playSound = (type: 'flap' | 'hit' | 'game_over') => {
    let sound: HTMLAudioElement | null = null;
    
    if (type === 'flap') sound = audioFlap.current;
    else if (type === 'hit') sound = audioHit.current;
    else if (type === 'game_over') sound = audioGameOver.current;

    if (sound) {
      sound.currentTime = 0;
      // Using a promise catch to prevent unhandled rejection errors in console
      const playPromise = sound.play();
      if (playPromise !== undefined) {
        playPromise.catch(e => {
          console.warn(`Audio play failed (${type}):`, e);
        });
      }
    }
  };

  const resetGame = () => {
    birdY.current = GAME_HEIGHT / 2;
    birdVelocity.current = 0;
    birdRotation.current = 0;
    pipes.current = [];
    frameCount.current = 0;
    scoreRef.current = 0;
    setScore(0);
    setGameState(GameState.START);
    render();
  };

  const gameOver = () => {
    if (gameState === GameState.GAME_OVER) return;
    
    playSound('hit');
    playSound('game_over');
    
    setGameState(GameState.GAME_OVER);
    if (loopRef.current) {
      cancelAnimationFrame(loopRef.current);
      loopRef.current = null;
    }
    
    if (scoreRef.current > highScore) {
      setHighScore(scoreRef.current);
    }
    
    render(); 
  };

  const update = () => {
    frameCount.current++;

    // Bird Physics
    birdVelocity.current += PHYSICS.GRAVITY;
    birdY.current += birdVelocity.current;

    // Rotation based on velocity
    birdRotation.current = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, (birdVelocity.current * 0.1)));

    // Floor/Ceiling Collision
    if (birdY.current + PHYSICS.BIRD_HEIGHT >= GAME_HEIGHT || birdY.current < 0) {
      gameOver();
      return;
    }

    // Pipe Spawning
    if (frameCount.current % PHYSICS.PIPE_SPAWN_RATE === 0) {
      // Calculate random height for the bottom of the top pipe
      // Leaving space for gap and floor
      const minPipeHeight = 50;
      const maxPipeHeight = GAME_HEIGHT - PHYSICS.PIPE_GAP - minPipeHeight;
      const randomHeight = Math.floor(Math.random() * (maxPipeHeight - minPipeHeight + 1)) + minPipeHeight;

      pipes.current.push({
        x: GAME_WIDTH,
        topHeight: randomHeight,
        passed: false,
      });
    }

    // Pipe Logic
    pipes.current.forEach(pipe => {
      pipe.x -= PHYSICS.PIPE_SPEED;

      // Collision Detection
      const birdLeft = PHYSICS.BIRD_X;
      const birdRight = PHYSICS.BIRD_X + PHYSICS.BIRD_WIDTH;
      const birdTop = birdY.current;
      const birdBottom = birdY.current + PHYSICS.BIRD_HEIGHT;

      const pipeLeft = pipe.x;
      const pipeRight = pipe.x + PHYSICS.PIPE_WIDTH;
      
      const topPipeBottom = pipe.topHeight;
      const bottomPipeTop = pipe.topHeight + PHYSICS.PIPE_GAP;

      // Hitbox padding: Since the bird is now big, we increase padding 
      // so the empty corners of the image don't trigger a collision unfairly.
      const hitPadding = 12;

      // Check if bird is within pipe horizontal area
      if (birdRight - hitPadding > pipeLeft && birdLeft + hitPadding < pipeRight) {
        // Check vertical collision (hitting top pipe OR hitting bottom pipe)
        if (birdTop + hitPadding < topPipeBottom || birdBottom - hitPadding > bottomPipeTop) {
          gameOver();
        }
      }

      // Score Update
      if (!pipe.passed && birdLeft > pipeRight) {
        pipe.passed = true;
        scoreRef.current += 1;
        setScore(scoreRef.current);
      }
    });

    // Remove off-screen pipes
    if (pipes.current.length > 0 && pipes.current[0].x < -PHYSICS.PIPE_WIDTH) {
      pipes.current.shift();
    }
  };

  const render = () => {
    const canvas = canvasRef.current;
    if (!canvas || !assets.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw Background
    ctx.drawImage(assets.current.background, 0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Draw Pipes
    pipes.current.forEach(pipe => {
      // Draw Top Pipe
      ctx.save();
      ctx.translate(pipe.x, pipe.topHeight);
      ctx.scale(1, -1);
      // Draw pipe body extending "upwards" (which is down in local coords due to flip)
      ctx.drawImage(assets.current!.pipe, 0, 0, PHYSICS.PIPE_WIDTH, 800); 
      ctx.restore();

      // Draw Bottom Pipe
      ctx.drawImage(assets.current!.pipe, pipe.x, pipe.topHeight + PHYSICS.PIPE_GAP, PHYSICS.PIPE_WIDTH, 800); 
    });

    // Draw Bird
    ctx.save();
    ctx.translate(PHYSICS.BIRD_X + PHYSICS.BIRD_WIDTH / 2, birdY.current + PHYSICS.BIRD_HEIGHT / 2);
    ctx.rotate(birdRotation.current);
    ctx.drawImage(
      assets.current.bird, 
      -PHYSICS.BIRD_WIDTH / 2, 
      -PHYSICS.BIRD_HEIGHT / 2, 
      PHYSICS.BIRD_WIDTH, 
      PHYSICS.BIRD_HEIGHT
    );
    ctx.restore();
  };

  const gameLoop = useCallback(() => {
    if (gameState === GameState.PLAYING) {
      update();
      render();
      loopRef.current = requestAnimationFrame(gameLoop);
    }
  }, [gameState]);

  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      loopRef.current = requestAnimationFrame(gameLoop);
    }
    return () => {
      if (loopRef.current) cancelAnimationFrame(loopRef.current);
    };
  }, [gameState, gameLoop]);

  const handleAction = useCallback(() => {
    if (!assetsLoaded || error) return;

    if (gameState === GameState.START) {
      setGameState(GameState.PLAYING);
      birdVelocity.current = PHYSICS.FLAP_STRENGTH;
      playSound('flap');
    } else if (gameState === GameState.PLAYING) {
      birdVelocity.current = PHYSICS.FLAP_STRENGTH;
      playSound('flap');
    } else if (gameState === GameState.GAME_OVER) {
      resetGame();
    }
  }, [gameState, assetsLoaded, error]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleAction();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleAction]);

  return (
    <div 
      className="relative select-none" 
      style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}
      onMouseDown={handleAction}
      onTouchStart={(e) => {
        handleAction();
      }}
    >
      <canvas
        ref={canvasRef}
        width={GAME_WIDTH}
        height={GAME_HEIGHT}
        className="block bg-sky-300 cursor-pointer"
      />

      {/* Score HUD - Moved to Top Right as requested */}
      <div className="absolute top-4 right-4 text-right pointer-events-none z-10">
        <span className="text-white font-bold text-5xl drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] font-mono">
          {score}
        </span>
      </div>

      {/* Start Screen */}
      {gameState === GameState.START && !error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none bg-black/10">
          <div className="bg-white/90 p-6 rounded-xl border-2 border-black text-center animate-bounce">
            <h1 className="text-2xl font-bold mb-2">Get Ready!</h1>
            <p className="text-gray-600">Tap or Press Space</p>
          </div>
        </div>
      )}

      {/* Game Over Screen */}
      {gameState === GameState.GAME_OVER && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-20 bg-black/50 backdrop-blur-sm">
          <div className="bg-[#ded895] p-6 rounded-lg border-4 border-[#543847] text-center w-64 shadow-2xl transform transition-all scale-100">
            <h2 className="text-[#e08028] text-3xl font-black mb-4 drop-shadow-md tracking-wider">GAME OVER</h2>
            
            <div className="flex justify-between mb-4 px-4">
              <div className="flex flex-col">
                <span className="text-[#e08028] font-bold text-xs uppercase">Score</span>
                <span className="text-white font-mono text-2xl drop-shadow-md">{score}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[#e08028] font-bold text-xs uppercase">Best</span>
                <span className="text-white font-mono text-2xl drop-shadow-md">{highScore}</span>
              </div>
            </div>

            <div className="mb-4">
               <p className="text-[#543847] font-bold text-sm">Refresh to Restart</p>
            </div>

            <button 
              className="mt-1 bg-sky-400 hover:bg-sky-500 text-white font-bold py-2 px-6 rounded-full border-b-4 border-sky-600 active:border-b-0 active:translate-y-1 transition-all"
              onClick={(e) => {
                e.stopPropagation(); // Prevent game canvas click
                resetGame();
              }}
            >
              RESTART
            </button>
          </div>
        </div>
      )}
      
      {!assetsLoaded && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900 text-white z-50">
          Loading Assets...
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 text-red-500 z-50 p-4 text-center">
          <p className="font-bold mb-2">Error Loading Game</p>
          <p className="text-sm break-words">{error}</p>
        </div>
      )}
    </div>
  );
};