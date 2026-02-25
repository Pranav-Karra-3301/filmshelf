"use client";

import { Modal } from "@/components/ui/Modal";

interface VideoPlayerProps {
  videoKey: string;
  isOpen: boolean;
  onClose: () => void;
}

function VideoPlayer({ videoKey, isOpen, onClose }: VideoPlayerProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="full" className="!p-0">
      <div className="relative w-full" style={{ aspectRatio: "16 / 9" }}>
        <iframe
          src={`https://www.youtube.com/embed/${videoKey}?autoplay=1&rel=0`}
          title="Trailer"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 w-full h-full rounded-lg"
        />
      </div>
    </Modal>
  );
}

export { VideoPlayer };
