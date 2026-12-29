"use client";

import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useEffect } from "react";

interface ImageZoomProps {
  imagem: {
    image?: string;
    src?: string;
    title: string;
    format: string;
  };
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasMultiple?: boolean;
}

export default function ImageZoom({
  imagem,
  onClose,
  onPrev,
  onNext,
  hasMultiple,
}: ImageZoomProps) {
  // Descobre qual chave de imagem está preenchida e garante que não seja uma string vazia
  const urlImagem = imagem.image || imagem.src;

  // Bloqueia o scroll da página ao abrir
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  useEffect(() => {
    // Bloqueia o scroll da página ao abrir
    document.body.style.overflow = "hidden";

    // Função que escuta as teclas pressionadas
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && hasMultiple && onPrev) {
        onPrev();
      } else if (e.key === "ArrowRight" && hasMultiple && onNext) {
        onNext();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    // Limpeza ao fechar o modal: restaura o scroll e remove o evento do teclado
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, onPrev, onNext, hasMultiple]);

  // SE NÃO HOUVER UMA URL VÁLIDA, NÃO RENDERIZA O MODAL (Corrige o erro do console)
  if (!urlImagem || urlImagem.trim() === "") {
    return null;
  }

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 md:p-10 animate-fade-in">
      {/* Botão de Fechar */}
      <button
        className="absolute top-4 right-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white text-2xl font-light hover:bg-white/20 active:scale-95 transition-all"
        onClick={onClose}
      >
        <X />
      </button>
      {/* Container da Imagem */}
      {hasMultiple && onPrev && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation(); // Impede que o clique feche o modal
            onPrev();
          }}
          className="absolute left-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-all cursor-pointer"
        >
          {/* Seu ícone de seta esquerda */}
          &lsaquo;
        </button>
      )}
      <div
        className="w-full flex h-full items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={urlImagem} // Usa a URL tratada e validada
          alt={imagem.title || "Zoom da imagem"}
          className="w-2xl object-cover"
        />
      </div>
      {hasMultiple && onNext && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation(); // Impede que o clique feche o modal
            onNext();
          }}
          className="absolute right-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-all cursor-pointer"
        >
          {/* Seu ícone de seta direita */}
          &rsaquo;
        </button>
      )}
    </div>
  );
}
