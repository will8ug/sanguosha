// 三国杀游戏核心逻辑

// 卡牌类
class Card {
  constructor(type) {
    this.type = type;
  }
  
  toString() {
    return this.type;
  }
}

// 玩家类
class Player {
  constructor(name) {
    this.name = name;
    this.hp = 4;
    this.maxHp = 4;
    this.handCards = [];
    this.hasUsedKill = false; // 每回合只能出一次杀
  }
  
  // 抽牌
  drawCard(deck, count = 1) {
    for (let i = 0; i < count; i++) {
      const card = deck.drawCard();
      if (card) {
        this.handCards.push(card);
      }
    }
  }
  
  // 出牌
  playCard(cardIndex) {
    if (cardIndex >= 0 && cardIndex < this.handCards.length) {
      const card = this.handCards[cardIndex];
      this.handCards.splice(cardIndex, 1);
      return card;
    }
    return null;
  }
  
  // 弃牌
  discardCard(cardIndex) {
    return this.playCard(cardIndex); // 弃牌和出牌逻辑相同，都是从手牌中移除
  }
  
  // 受到伤害
  takeDamage(damage) {
    this.hp = Math.max(0, this.hp - damage);
    return this.hp;
  }
  
  // 使用桃回复血量
  usePeach() {
    if (this.hp < this.maxHp) {
      this.hp++;
      return true;
    }
    return false;
  }
  
  // 重置回合状态
  resetTurnState() {
    this.hasUsedKill = false;
  }
  
  // 获取当前状态描述
  getStatus() {
    return `${this.name}: ${this.hp}/${this.maxHp} 血，手牌 ${this.handCards.length} 张`;
  }
}

// 牌堆类
class Deck {
  constructor() {
    this.cards = [];
    this.discardedCards = [];
    this.initializeDeck();
  }
  
  // 初始化牌堆
  initializeDeck() {
    // 标准版数量：杀44张，闪24张，桃8张
    const cardCounts = {
      '杀': 44,
      '闪': 24,
      '桃': 8
    };
    
    // 创建卡牌
    for (const [type, count] of Object.entries(cardCounts)) {
      for (let i = 0; i < count; i++) {
        this.cards.push(new Card(type));
      }
    }
    
    // 洗牌
    this.shuffle();
  }
  
  // 洗牌算法
  shuffle() {
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }
  
  // 抽牌
  drawCard() {
    if (this.cards.length === 0) {
      // 牌堆用完了，重新洗牌弃牌堆
      this.cards = this.discardedCards;
      this.discardedCards = [];
      this.shuffle();
    }
    
    return this.cards.pop();
  }
  
  // 弃牌
  discardCard(card) {
    this.discardedCards.push(card);
  }
  
  // 获取当前牌堆数量
  getRemainingCards() {
    return this.cards.length;
  }
}

// 游戏主类
class SanGuoShaGame {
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
  getCurrentPlayer() {
    return this.players[this.currentPlayerIndex];
  }
  
  // 获取对手玩家
  getOpponentPlayer() {
    return this.players[(this.currentPlayerIndex + 1) % 2];
  }
  
  // 初始化游戏
  initialize() {
    // 给每个玩家发4张初始手牌
    for (const player of this.players) {
      player.drawCard(this.deck, 4);
    }
  }
  
  // 切换到下一个玩家
  nextTurn() {
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % 2;
    const currentPlayer = this.getCurrentPlayer();
    currentPlayer.resetTurnState();
  }
  
  // 执行抽牌阶段
  drawPhase() {
    const currentPlayer = this.getCurrentPlayer();
    currentPlayer.drawCard(this.deck, 2);
    return `${currentPlayer.name} 抽牌阶段，抽取了 2 张牌`;
  }
  
  // 执行弃牌阶段
  discardPhase() {
    const currentPlayer = this.getCurrentPlayer();
    const excessCards = currentPlayer.handCards.length - currentPlayer.hp;
    
    if (excessCards > 0) {
      return {
        needDiscard: true,
        excessCards: excessCards,
        message: `${currentPlayer.name} 需要弃牌 ${excessCards} 张`
      };
    }
    
    return {
      needDiscard: false,
      message: `${currentPlayer.name} 无需弃牌`
    };
  }
  
  // 检查游戏是否结束
  checkGameOver() {
    for (const player of this.players) {
      if (player.hp <= 0) {
        this.gameOver = true;
        // 获胜者是另一个玩家
        this.winner = this.players.find(p => p !== player);
        return true;
      }
    }
    return false;
  }
  
  // 出杀操作
  useKill() {
    const currentPlayer = this.getCurrentPlayer();
    const opponentPlayer = this.getOpponentPlayer();
    
    if (currentPlayer.hasUsedKill) {
      return { success: false, message: '您已经出过杀了，每回合只能出一次杀' };
    }
    
    currentPlayer.hasUsedKill = true;
    return { success: true, message: `${currentPlayer.name} 对 ${opponentPlayer.name} 使用了杀！` };
  }
  
  // 出闪操作
  use闪() {
    const opponentPlayer = this.getOpponentPlayer();
    return { success: true, message: `${opponentPlayer.name} 出闪躲避了伤害！` };
  }
  
  // 造成伤害
  dealDamage() {
    const opponentPlayer = this.getOpponentPlayer();
    opponentPlayer.takeDamage(1);
    return { success: true, message: `${opponentPlayer.name} 受到了 1 点伤害！` };
  }
  
  // 使用桃操作
  usePeach() {
    const currentPlayer = this.getCurrentPlayer();
    const result = currentPlayer.usePeach();
    if (result) {
      return { success: true, message: `${currentPlayer.name} 使用了桃，回复了 1 点体力！` };
    } else {
      return { success: false, message: '您的体力已经是满的了' };
    }
  }
  
  // 获取当前游戏状态
  getGameStatus() {
    const status = [];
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

module.exports = { SanGuoShaGame, Player, Card, Deck };
