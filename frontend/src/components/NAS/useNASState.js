import { useState } from 'react';

export default function useNASState() {
  const [selectedItems, setSelectedItems] = useState([]);
  const [contextMenu, setContextMenu] = useState(null);
  const [inlineEdit, setInlineEdit] = useState(null);
  const [dragOverTarget, setDragOverTarget] = useState(null);
  const [iconPositions, setIconPositions] = useState(
    () => JSON.parse(localStorage.getItem('msp_icon_positions') || '{}')
  );

  return {
    selectedItems,
    setSelectedItems,
    contextMenu,
    setContextMenu,
    inlineEdit,
    setInlineEdit,
    dragOverTarget,
    setDragOverTarget,
    iconPositions,
    setIconPositions,
  };
}
