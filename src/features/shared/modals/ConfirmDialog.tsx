import React from "react";
import {
  Users, Trash2, AlertCircle
} from "lucide-react";
import { motion } from "motion/react";

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "تأكيد",
  type = "danger",
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  type?: "danger" | "warning" | "primary";
}) {
  if (!isOpen) return null;

  const colors = {
    danger: "bg-rose-50 text-rose-600",
    warning: "bg-amber-50 text-amber-600",
    primary: "bg-indigo-50 text-indigo-600",
  };

  const btnColors = {
    danger: "bg-rose-600 text-white hover:bg-rose-700",
    warning: "bg-amber-600 text-white hover:bg-amber-700",
    primary: "bg-indigo-600 text-white hover:bg-indigo-700",
  };

  const Icon =
    type === "danger" ? Trash2 : type === "warning" ? AlertCircle : Users;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-xl text-center border border-slate-200/80"
      >
        <div
          className={`h-12 w-12 ${colors[type]} rounded-xl flex items-center justify-center mb-3 mx-auto shadow-2xs`}
        >
          <Icon size={24} />
        </div>
        <h3 className="text-base font-extrabold text-slate-800 mb-1.5">{title}</h3>
        <p className="text-slate-500 mb-5 leading-relaxed text-xs font-medium">
          {message}
        </p>
        <div className="flex gap-2.5">
          <button
            onClick={onClose}
            className="flex-1 px-3 py-2.5 bg-slate-100 text-slate-600 font-bold text-xs rounded-xl hover:bg-slate-200 transition-all cursor-pointer"
          >
            تراجع
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`flex-1 px-3 py-2.5 ${btnColors[type]} font-bold text-xs rounded-xl shadow-2xs transition-all cursor-pointer`}
          >
            {confirmText}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
