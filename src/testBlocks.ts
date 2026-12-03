import type { Block } from './blocks';

const block = (x: number, y: number, hp: number): Block => ({ x, y, width: 48, height: 40, hp });

/** 暫時的固定測試方塊,之後會由方塊管理取代 */
export function createTestBlocks(): Block[] {
  return [
    block(0, 140, 8),
    block(102, 100, 12),
    // 兩塊緊貼,用來測試接縫
    block(156, 200, 15),
    block(204, 200, 6),
    block(294, 150, 10),
    block(60, 290, 5),
    block(252, 320, 20),
  ];
}
