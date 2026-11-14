import Swal from 'sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';

export const SWAL_CONFIRM = {
  confirmButtonColor: '#ff6a00',
  cancelButtonColor: '#6b7280',
};

export const confirmAction = ({
  title,
  text,
  confirmButtonText = 'Yes, continue',
  icon = 'question',
  confirmButtonColor = SWAL_CONFIRM.confirmButtonColor,
}) =>
  Swal.fire({
    title,
    text,
    icon,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText: 'Cancel',
    confirmButtonColor,
    cancelButtonColor: SWAL_CONFIRM.cancelButtonColor,
  });

export const showSuccess = (title, text) =>
  Swal.fire({
    title,
    text,
    icon: 'success',
    confirmButtonColor: SWAL_CONFIRM.confirmButtonColor,
  });

export const showError = (title, text) =>
  Swal.fire({
    title,
    text,
    icon: 'error',
    confirmButtonColor: SWAL_CONFIRM.confirmButtonColor,
  });

export const showInfo = (title, text) =>
  Swal.fire({
    title,
    text,
    icon: 'info',
    confirmButtonColor: SWAL_CONFIRM.confirmButtonColor,
  });
