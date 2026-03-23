import { useCallback } from 'react';
import axios from 'axios';
import { ensureSlash } from '../../utils/pathUtils';

export default function useNASDragDrop({
  selectedItems,
  setSelectedItems,
  dragOverTarget,
  setDragOverTarget,
  desktopRef,
  isMobile,
  iconPositions,
  setIconPositions,
  desktopItems,
  refreshPath,
  setSnackbar,
}) {
  const handleDragStart = useCallback((e, item, sourceId) => {
    const rect = e.target.getBoundingClientRect();
    const offsetX = e.clientX - rect.left;
    const offsetY = e.clientY - rect.top;
    const safePath = ensureSlash(item.fullPath);

    let currentSelection = selectedItems;
    if (!selectedItems.includes(safePath)) {
      currentSelection = [safePath];
      setSelectedItems(currentSelection);
    }

    e.dataTransfer.setData('application/json', JSON.stringify({
      draggedPaths: currentSelection,
      anchorPath: safePath,
      sourceId: sourceId,
      offsetX,
      offsetY
    }));
    e.dataTransfer.effectAllowed = 'move';
  }, [selectedItems, setSelectedItems]);

  const handleDragOver = useCallback((e, itemPath = null) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const safeItemPath = itemPath ? ensureSlash(itemPath) : null;
    if (safeItemPath && dragOverTarget !== safeItemPath) {
      setDragOverTarget(safeItemPath);
    }
  }, [dragOverTarget, setDragOverTarget]);

  const handleDragLeave = useCallback((e, itemPath = null) => {
    const safeItemPath = itemPath ? ensureSlash(itemPath) : null;
    if (safeItemPath && dragOverTarget === safeItemPath) {
      setDragOverTarget(null);
    }
  }, [dragOverTarget, setDragOverTarget]);

  const handleDrop = useCallback(async (e, targetPath, targetId) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverTarget(null);

    try {
      const dataString = e.dataTransfer.getData('application/json');
      if (!dataString) return;
      const { draggedPaths, anchorPath, sourceId, offsetX, offsetY } = JSON.parse(dataString);

      const safeTargetPath = ensureSlash(targetPath);
      const cleanTargetPath = safeTargetPath.endsWith('/') && safeTargetPath !== '/' ? safeTargetPath.slice(0, -1) : safeTargetPath;

      if (draggedPaths.some(p => safeTargetPath === p || safeTargetPath.startsWith(p + '/'))) {
        alert("폴더를 자기 자신이나 하위 폴더로 이동할 수 없습니다.");
        return;
      }

      if (sourceId === 'desktop' && targetId === 'desktop' && safeTargetPath === '/') {
        if (desktopRef.current && !isMobile) {
          const deskRect = desktopRef.current.getBoundingClientRect();
          const dropX = e.clientX - deskRect.left - (offsetX || 40);
          const dropY = e.clientY - deskRect.top - (offsetY || 40);

          const snappedX = Math.max(0, Math.round((dropX - 20) / 110)) * 110 + 20;
          const snappedY = Math.max(0, Math.round((dropY - 20) / 105)) * 105 + 20;

          const anchorOldPos = iconPositions[anchorPath] || { x: 0, y: 0 };
          const deltaX = snappedX - anchorOldPos.x;
          const deltaY = snappedY - anchorOldPos.y;

          let collision = false;
          const newPositions = {};

          draggedPaths.forEach(path => {
            const oldPos = iconPositions[path] || { x: 0, y: 0 };
            const nx = Math.max(20, oldPos.x + deltaX);
            const ny = Math.max(20, oldPos.y + deltaY);
            newPositions[path] = { x: nx, y: ny };

            const isOccupied = desktopItems.some(item => {
              const p = ensureSlash(item.fullPath);
              if (draggedPaths.includes(p)) return false;
              const pos = iconPositions[p];
              return pos && pos.x === nx && pos.y === ny;
            });

            if (isOccupied) collision = true;
          });

          if (collision) return;

          setIconPositions(prev => ({ ...prev, ...newPositions }));
        }
        return;
      }

      let refreshNeeded = new Set();
      refreshNeeded.add(cleanTargetPath || '/');
      let movedCount = 0;

      await Promise.all(draggedPaths.map(async (oldPath) => {
        const safeOldPath = ensureSlash(oldPath);
        const itemName = safeOldPath.split('/').pop();
        const newPath = (cleanTargetPath === '/' ? '' : cleanTargetPath) + '/' + itemName;

        if (safeOldPath === newPath) return;

        await axios.put('/api/file', { oldPath: safeOldPath, newPath }, { withCredentials: true });

        if (sourceId === 'desktop' && !isMobile) {
          setIconPositions(prev => {
            const n = { ...prev };
            delete n[safeOldPath];
            return n;
          });
        }

        refreshNeeded.add(ensureSlash(safeOldPath.substring(0, safeOldPath.lastIndexOf('/'))));
        movedCount++;
      }));

      if (movedCount > 0) {
        refreshNeeded.forEach(p => refreshPath(p));
        setSelectedItems([]);
        setSnackbar({ open: true, message: `${movedCount}개 항목 이동 완료`, severity: 'success' });
      }
    } catch (err) {}
  }, [
    setDragOverTarget,
    desktopRef,
    isMobile,
    iconPositions,
    setIconPositions,
    desktopItems,
    refreshPath,
    setSelectedItems,
    setSnackbar,
  ]);

  return {
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    handleDrop,
  };
}
