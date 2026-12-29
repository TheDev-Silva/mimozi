"use client";

import React from "react";
import { Trash2, X } from "lucide-react";
import { Product } from "../../types/type";

interface ConfirmDeleteModalProps {
  product: Product | null;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
}

export function ConfirmDeleteModal({
  product,
  deleting,
  onClose,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!product) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white max-w-md w-full rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-red-50/60">
          <h3 className="text-base font-bold text-red-800">
            Confirmar Exclusão
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-gray-400 hover:text-gray-700 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-700">
            Tem certeza que deseja remover{" "}
            <strong className="text-gray-900">{product.title}</strong>? Essa
            ação não pode ser desfeita.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-sm font-bold text-gray-700 cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={onConfirm}
              className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-bold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Trash2 size={15} />
              <span>{deleting ? "Removendo..." : "Confirmar Exclusão"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
