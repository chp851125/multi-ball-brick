export interface Block {
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
}

/** 扣 1 點血量,歸零就從清單移除 */
export function damageBlock(blocks: Block[], block: Block): void {
  block.hp -= 1;
  if (block.hp > 0) return;
  const index = blocks.indexOf(block);
  if (index >= 0) blocks.splice(index, 1);
}
