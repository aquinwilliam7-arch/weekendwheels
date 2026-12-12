import { useCallback, useRef, useState } from "react";
import Modal from "../components/Modal";
import { ModalContext } from "./modalContext";

const INITIAL_MODAL = {
  isOpen: false,
  title: "",
  message: "",
  type: "info",
  confirmText: "OK",
  cancelText: "Cancel",
  showCancel: false,
};

export function ModalProvider({ children }) {
  const [modal, setModal] = useState(INITIAL_MODAL);
  const callbacksRef = useRef({ onConfirm: null, onClose: null });

  const closeModal = useCallback(() => {
    const onClose = callbacksRef.current.onClose;
    callbacksRef.current = { onConfirm: null, onClose: null };
    setModal(INITIAL_MODAL);
    if (onClose) {
      onClose();
    }
  }, []);

  const confirmModal = useCallback(() => {
    const onConfirm = callbacksRef.current.onConfirm;
    callbacksRef.current = { onConfirm: null, onClose: null };
    setModal(INITIAL_MODAL);
    if (onConfirm) {
      onConfirm();
    }
  }, []);

  const showModal = useCallback((options) => {
    const normalized =
      typeof options === "string" ? { message: options } : options;
    const { onConfirm = null, onClose = null, ...modalProps } = normalized;

    callbacksRef.current = { onConfirm, onClose };
    setModal({
      ...INITIAL_MODAL,
      isOpen: true,
      ...modalProps,
    });
  }, []);

  return (
    <ModalContext.Provider value={{ showModal, closeModal }}>
      {children}
      <Modal
        isOpen={modal.isOpen}
        title={modal.title}
        message={modal.message}
        type={modal.type}
        confirmText={modal.confirmText}
        cancelText={modal.cancelText}
        showCancel={modal.showCancel}
        onConfirm={confirmModal}
        onClose={closeModal}
      />
    </ModalContext.Provider>
  );
}
