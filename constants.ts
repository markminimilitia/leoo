export const GAME_WIDTH = 360;
export const GAME_HEIGHT = 520;

export const ASSETS = {
  // Current Bird Image
  BIRD: 'https://image2url.com/images/1765970991091-0e412fdf-6818-4ead-884e-d9b8fc8d1471.png',
  
  // Background and Pipe
  BACKGROUND: 'https://raw.githubusercontent.com/samuelcust/flappy-bird-assets/master/sprites/background-day.png',
  PIPE: 'https://raw.githubusercontent.com/samuelcust/flappy-bird-assets/master/sprites/pipe-green.png',
  
  // Custom sounds
  SOUND_FLAP: 'https://image2url.com/files/1765971807759-8cc4fac0-7b5a-466e-8a5f-547287e6a238.mp3',
  SOUND_HIT: 'https://image2url.com/files/1765971807759-8cc4fac0-7b5a-466e-8a5f-547287e6a238.mp3',
  SOUND_GAME_OVER: 'https://image2url.com/files/1765971807759-8cc4fac0-7b5a-466e-8a5f-547287e6a238.mp3',
};

export const PHYSICS = {
  GRAVITY: 0.25,
  FLAP_STRENGTH: -4.5,
  PIPE_SPEED: 2,
  PIPE_SPAWN_RATE: 120, // Frames
  PIPE_GAP: 170, // Widened gap to make it fair for the bigger bird
  BIRD_X: 50,
  // Greatly increased size for "big and clear" visibility
  BIRD_WIDTH: 70,
  BIRD_HEIGHT: 70,
  PIPE_WIDTH: 55, 
};