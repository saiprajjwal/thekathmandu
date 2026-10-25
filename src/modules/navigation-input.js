const movementCodes=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
export function allowsSceneShortcut(event){
  return !event.defaultPrevented&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.isComposing&&!event.target?.closest?.('input,textarea,select,button,a,[contenteditable],dialog');
}
export function cameraKey(event){return allowsSceneShortcut(event)&&movementCodes.has(event.code);}
