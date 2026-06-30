import { useEffect } from 'react';

export interface ShortcutConfig {
  [key: string]: (e: KeyboardEvent) => void;
}

/**
 * A highly resilient, context-aware keyboard shortcuts hook for Twen-Learning.
 * Detects complex combos (e.g. "Ctrl+Space", "Ctrl+ArrowLeft", "Ctrl+H")
 * and standard keys ("Enter", "Tab", "Escape", "F2").
 * 
 * Automatically bypasses single character hotkeys if the user is typing in
 * an input or textarea, but permits system and modifier key combos.
 */
export const useKeyboardShortcuts = (config: ShortcutConfig) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputActive = 
        target && 
        (target.tagName === 'INPUT' || 
         target.tagName === 'TEXTAREA' || 
         target.isContentEditable);

      const keysPressed: string[] = [];
      if (e.ctrlKey) keysPressed.push('Ctrl');
      if (e.altKey) keysPressed.push('Alt');
      if (e.shiftKey) keysPressed.push('Shift');
      if (e.metaKey) keysPressed.push('Meta');
      
      let keyName = e.key;
      if (keyName === ' ') keyName = 'Space';
      
      const isModifier = ['Control', 'Alt', 'Shift', 'Meta'].includes(e.key);
      if (!isModifier) {
        keysPressed.push(keyName);
      }

      // Reconstruct key combinations, e.g. "Ctrl+Space", "Ctrl+ArrowLeft", "Enter"
      const combo = keysPressed.join('+');
      
      // Find matching shortcut handler
      let handler = config[combo] || config[e.key] || config[e.code];
      
      if (!handler) {
        const exactKey = e.key === ' ' ? 'Space' : e.key;
        handler = config[exactKey];
      }

      if (handler) {
        // If typing in input fields, ignore single characters (A, B, C, Space) to allow normal typing
        if (isInputActive) {
          const hasModifier = e.ctrlKey || e.altKey || e.metaKey;
          const isSystemKey = [
            'Enter', 'Escape', 'Tab', 
            'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 
            'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'
          ].includes(e.key);
          
          if (!hasModifier && !isSystemKey) {
            return;
          }
        }

        handler(e);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [config]);
};
