// Settings you change when your real renders / 3D files arrive.
export const CONFIG = {
  // Put your restaurant 3D file in public/models/ and set its path here,
  // e.g. 'models/restaurant.glb'. Empty = use the placeholder restaurant.
  // You can also test without editing: index.html?model=models/restaurant.glb
  modelUrl: '',
  modelScale: 1,                 // 1 = model is already in metres
  modelPosition: [0, 0, 0],      // shift the model if the floor is not at y=0
  spawn: { x: 0, z: 4.2, yawDeg: 0 },   // where the visitor starts
  keepKiosks: true,              // keep the interactive kiosks inside your model
  kioskPositions: [[-1.2, 2.0], [1.2, 2.0]],
  walkSpeed: 2.0,                // metres per second (left thumbstick)
  snapTurnDeg: 30,               // right thumbstick turn step
};
