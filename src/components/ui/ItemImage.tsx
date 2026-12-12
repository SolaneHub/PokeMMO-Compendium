import { useEffect, useState } from "react";

import { getItemSpriteUrl } from "@/utils/pokemonImageHelper";

interface ItemImageProps {
  item: string;
  className?: string;
}

const ItemImage = ({
  item,
  className = "w-5 h-5 mr-2 object-contain",
}: ItemImageProps) => {
  const spriteUrl = getItemSpriteUrl(item);
  const [imgSrc, setImgSrc] = useState<string | null>(spriteUrl);

  useEffect(() => {
    setImgSrc(spriteUrl);
  }, [spriteUrl]);

  if (!imgSrc) {
    return null;
  }

  return (
    <img
      src={imgSrc}
      alt={item}
      loading="lazy"
      decoding="async"
      className={className}
      onError={() => {
        setImgSrc(null);
      }}
    />
  );
};

export default ItemImage;
