// 三国杀游戏核心逻辑

// 卡牌类型（使用字符串字面量类型代替枚举，避免运行时问题）
type CardType = 'kill' | 'dodge' | 'peach';

// 卡牌类型中文名称映射
const CardTypeNames: Record<CardType, string> = {
  'kill': '杀',
  'dodge': '闪',
  'peach': '桃'
};

// 卡牌类
class Card {
  type: CardType;

  constructor(type: CardType) {
    this.type = type;
  }

  toString(): string {
    return CardTypeNames[this.type];
  }
}

// 玩家类
class Player {
  name: string;
  hp: number;
  maxHp: number;
  handCards: Card[];
  hasUsedKill: boolean; // 每回合只能出一次杀

  constructor(name: string) {
    this.name = name;
    this.hp = 4;
    this.maxHp = 4;
    this.handCards = [];
    this.hasUsedKill = false;
  }

  // 抽牌
  drawCard(deck: Deck, count: number = 1): void {
    for (let i = 0; i < count; i++) {
      const card = deck.drawCard();
      if (card) {
        this.handCards.push(card);
      }
    }
  }

  // 出牌
  playCard(cardIndex: number): Card | null {
    if (cardIndex >= 0 && cardIndex < this.handCards.length) {
      const card = this.handCards[cardIndex];
      this.handCards.splice(cardIndex, 1);
      return card || null;
    }
    return null;
  }

  // 弃牌
  discardCard(cardIndex: number): Card | null {
    return this.playCard(cardIndex); // 弃牌和出牌逻辑相同，都是从手牌中移除
  }

  // 受到伤害
  takeDamage(damage: number): number {
    this.hp = Math.max(0, this.hp - damage);
    return this.hp;
  }

  // 使用桃回复血量
  usePeach(): boolean {
    if (this.hp < this.maxHp) {
      this.hp++;
      return true;
    }
    return false;
  }

  // 重置回合状态
  resetTurnState(): void {
    this.hasUsedKill = false;
  }

  // 获取当前状态描述
  getStatus(): string {
    return `${this.name}: ${this.hp}/${this.maxHp} 血，手牌 ${this.handCards.length} 张`;
  }
}

// 牌堆类
class Deck {
  cards: (Card | undefined)[];
  discardedCards: Card[];

  constructor() {
    this.cards = [];
    this.discardedCards = [];
    this.initializeDeck();
  }

  // 初始化牌堆
  initializeDeck(): void {
    // 标准版数量：杀44张，闪24张，桃8张
    const cardCounts: Record<CardType, number> = {
      'kill': 44,
      'dodge': 24,
      'peach': 8
    };

    // 创建卡牌 - 直接遍历 CardType 值，避免 Object.keys() 的类型问题
    const cardTypes: CardType[] = ['kill', 'dodge', 'peach'];
    for (const type of cardTypes) {
      const count = cardCounts[type];
      for (let i = 0; i < count; i++) {
        this.cards.push(new Card(type));
      }
    }

    // 洗牌
    this.shuffle();
  }

  // 洗牌算法
  shuffle(): void {
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = this.cards[i];
      this.cards[i] = this.cards[j];
      this.cards[j] = temp;
    }
  }

  // 抽牌
  drawCard(): Card | null {
    if (this.cards.length === 0) {
      // 牌堆用完了，重新洗牌弃牌堆
      this.cards = this.discardedCards;
      this.discardedCards = [];
      this.shuffle();
    }

    return this.cards.pop() || null;
  }

  // 弃牌
  discardCard(card: Card): void {
    this.discardedCards.push(card);
  }

  // 获取当前牌堆数量
  getRemainingCards(): number {
    return this.cards.length;
  }
}

// 游戏主类
class SanGuoShaGame {
  deck: Deck;
  players: Player[];
  currentPlayerIndex: number;
  gameOver: boolean;
  winner: Player | null;

  constructor() {
    this.deck = new Deck();
    this.players = [
      new Player('玩家1'),
      new Player('玩家2')
    ];
    this.currentPlayerIndex = 0;
    this.gameOver = false;
    this.winner = null;
  }

  // 获取当前玩家
  getCurrentPlayer(): Player {
    return this.players[this.currentPlayerIndex] as Player;
  }

  // 获取对手玩家
  getOpponentPlayer(): Player {
    return this.players[(this.currentPlayerIndex + 1) % 2] as Player;
  }

  // 初始化游戏
  initialize(): void {
    // 给每个玩家发4张初始手牌
    for (const player of this.players) {
      player.drawCard(this.deck, 4);
    }
  }

  // 切换到下一个玩家
  nextTurn(): void {
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % 2;
    const currentPlayer = this.getCurrentPlayer();
    currentPlayer.resetTurnState();
  }

  // 执行抽牌阶段
  drawPhase(): string {
    const currentPlayer = this.getCurrentPlayer();
    currentPlayer.drawCard(this.deck, 2);
    return `${currentPlayer.name} 抽牌阶段，抽取了 2 张牌`;
  }

  // 执行弃牌阶段
  discardPhase(): {
    needDiscard: boolean;
    excessCards?: number;
    message: string;
  } {
    const currentPlayer = this.getCurrentPlayer();
    const excessCards = currentPlayer.handCards.length - currentPlayer.hp;

    if (excessCards > 0) {
      return {
        needDiscard: true,
        excessCards,
        message: `${currentPlayer.name} 需要弃牌 ${excessCards} 张`
      };
    }

    return {
      needDiscard: false,
      message: `${currentPlayer.name} 无需弃牌`
    };
  }

  // 检查游戏是否结束
  checkGameOver(): boolean {
    for (const player of this.players) {
      if (player.hp <= 0) {
        this.gameOver = true;
        // 获胜者是另一个玩家
        this.winner = this.players.find(p => p !== player) || null;
        return true;
      }
    }
    return false;
  }

  // 出杀操作
  useKill(): { success: boolean; message: string } {
    const currentPlayer = this.getCurrentPlayer();
    const opponentPlayer = this.getOpponentPlayer();

    if (currentPlayer.hasUsedKill) {
      return { success: false, message: '您已经出过杀了，每回合只能出一次杀' };
    }

    currentPlayer.hasUsedKill = true;
    return { success: true, message: `${currentPlayer.name} 对 ${opponentPlayer.name} 使用了杀！` };
  }

  // 出闪操作
  useDodge(): { success: boolean; message: string } {
    const opponentPlayer = this.getOpponentPlayer();
    return { success: true, message: `${opponentPlayer.name} 出闪躲避了伤害！` };
  }

  // 造成伤害
  dealDamage(): { success: boolean; message: string } {
    const opponentPlayer = this.getOpponentPlayer();
    opponentPlayer.takeDamage(1);
    return { success: true, message: `${opponentPlayer.name} 受到了 1 点伤害！` };
  }

  // 使用桃操作
  usePeach(): { success: boolean; message: string } {
    const currentPlayer = this.getCurrentPlayer();
    const result = currentPlayer.usePeach();
    if (result) {
      return { success: true, message: `${currentPlayer.name} 使用了桃，回复了 1 点体力！` };
    } else {
      return { success: false, message: '您的体力已经是满的了' };
    }
  }

  // 获取当前游戏状态
  getGameStatus(): string {
    const status: string[] = [];
    status.push('=== 当前游戏状态 ===');
    for (const player of this.players) {
      status.push(player.getStatus());
    }
    status.push(`当前回合：${this.getCurrentPlayer().name}`);
    status.push(`牌堆剩余：${this.deck.getRemainingCards()} 张`);
    status.push('==================');
    return status.join('\n');
  }
}

export { SanGuoShaGame, Player, Card, Deck, CardType };