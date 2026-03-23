import { useCallback } from 'react';
import { ensureSlash } from '../../utils/pathUtils';

export default function useNASContextActions({
  setFocusedContext,
  setContextMenu,
  selectedItems,
  setSelectedItems,
  isMobile,
  inlineEdit,
  openFolderWindow,
  openFileWindow,
}) {
  const handleContextMenuClose = useCallback(() => {
    setContextMenu(null);
  }, [setContextMenu]);

  const handleContextMenu = useCallback((e, type, contextData) => {
    e.preventDefault();
    e.stopPropagation();

    setFocusedContext(contextData.windowId || 'desktop');
    setContextMenu({
      mouseX: e.clientX,
      mouseY: e.clientY,
      type,
      ...contextData,
    });

    const safePath = contextData.item ? ensureSlash(contextData.item.fullPath) : null;
    if (safePath && !selectedItems.includes(safePath)) {
      setSelectedItems([safePath]);
    }
  }, [setFocusedContext, setContextMenu, selectedItems, setSelectedItems]);

  const handleItemClick = useCallback((e, safePath, item) => {
    e.stopPropagation();
    const isCtrlOrCmd = e.ctrlKey || e.metaKey;

    if (isCtrlOrCmd) {
      setSelectedItems(prev =>
        prev.includes(safePath)
          ? prev.filter(p => p !== safePath)
          : [...prev, safePath]
      );
    } else {
      setSelectedItems([safePath]);
    }

    if (isMobile && !inlineEdit) {
      if (item.type === 'folder') openFolderWindow(item);
      else openFileWindow(item, false);
    }
  }, [setSelectedItems, isMobile, inlineEdit, openFolderWindow, openFileWindow]);

  return {
    handleContextMenuClose,
    handleContextMenu,
    handleItemClick,
  };
}
