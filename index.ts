// 三国杀游戏入口文件
import * as readline from 'readline';
import { SanGuoShaGame, Card, Player, CardType } from './game';

// 创建命令行交互接口
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// 游戏实例
let game: SanGuoShaGame;

// 显示欢迎信息
function showWelcome(): void {
  console.log('====================================');
  console.log('          极简版三国杀 MVP          ');
  console.log('====================================');
  console.log('游戏规则：');
  console.log('1. 1v1对战，每个玩家初始4点血量');
  console.log('2. 卡牌包括：杀（44张）、闪（24张）、桃（8张）');
  console.log('3. 每回合流程：抽牌→出牌→弃牌');
  console.log('4. 每回合只能出一次杀，对手可出闪躲避');
  console.log('5. 桃可回复1点血量，上限4点');
  console.log('6. 当血量≤0时，游戏结束');
  console.log('====================================\n');
}

// 显示手牌
function showHandCards(player: Player): void {
  console.log(`${player.name}的手牌：`);
  player.handCards.forEach((card, index) => {
    console.log(`${index + 1}. ${card}`);
  });
  console.log('');
}

// 等待用户输入
function askQuestion(question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

// 执行游戏回合
async function playTurn(): Promise<boolean> {
  const currentPlayer = game.getCurrentPlayer();
  console.log(`\n=== ${currentPlayer.name} 的回合 ===`);
  
  // 1. 抽牌阶段
  console.log(game.drawPhase());
  console.log(game.getGameStatus());
  await askQuestion('按回车键继续...');
  
  // 2. 出牌阶段
  console.log('\n=== 出牌阶段 ===');
  await playCardPhase();
  
  // 3. 弃牌阶段
  console.log('\n=== 弃牌阶段 ===');
  await discardPhase();
  
  // 检查游戏是否结束
  if (game.checkGameOver()) {
    return false; // 游戏结束
  }
  
  // 切换到下一个玩家
  game.nextTurn();
  return true; // 游戏继续
}

// 出牌阶段
async function playCardPhase(): Promise<void> {
  const currentPlayer = game.getCurrentPlayer();
  let canContinue = true;
  
  while (canContinue) {
    console.log(game.getGameStatus());
    showHandCards(currentPlayer);
    
    console.log('请选择操作：');
    console.log('1. 出杀');
    console.log('2. 使用桃');
    console.log('3. 结束出牌阶段');
    
    const choice = await askQuestion('请输入选项（1-3）：');
    
    switch (choice) {
      case '1':
        await handleUseKill();
        break;
      case '2':
        await handleUsePeach();
        break;
      case '3':
        canContinue = false;
        break;
      default:
        console.log('无效选项，请重新输入！');
    }
    
    // 检查游戏是否结束
    if (game.gameOver) {
      canContinue = false;
    }
  }
}

// 处理出杀操作
async function handleUseKill(): Promise<void> {
  const currentPlayer = game.getCurrentPlayer();
  const opponentPlayer = game.getOpponentPlayer();
  
  // 检查是否有杀
  const killCards = currentPlayer.handCards.filter(card => card.type === 'kill');
  if (killCards.length === 0) {
    console.log('您没有杀可以出！');
    await askQuestion('按回车键继续...');
    return;
  }
  
  // 选择要出的杀
  console.log('请选择要出的杀：');
  currentPlayer.handCards.forEach((card, index) => {
    if (card.type === 'kill') {
      console.log(`${index + 1}. ${card}`);
    }
  });
  
  const cardChoice = await askQuestion('请输入杀的编号：');
  const cardIndex = parseInt(cardChoice) - 1;
  
  if (isNaN(cardIndex) || cardIndex < 0 || cardIndex >= currentPlayer.handCards.length) {
    console.log('无效的卡牌编号！');
    await askQuestion('按回车键继续...');
    return;
  }
  
  const card = currentPlayer.handCards[cardIndex];
  if (!card || card.type !== 'kill') {
    console.log('您选择的不是杀！');
    await askQuestion('按回车键继续...');
    return;
  }
  
  // 出杀
  const result = game.useKill();
  if (result.success) {
    currentPlayer.playCard(cardIndex); // 从手牌中移除
    console.log(result.message);
    
    // 对手选择是否出闪
    await handleDefense();
  } else {
    console.log(result.message);
  }
  
  await askQuestion('按回车键继续...');
}

// 处理防御（出闪）
async function handleDefense(): Promise<void> {
  const opponentPlayer = game.getOpponentPlayer();
  
  // 检查对手是否有闪
  const hasDodge = opponentPlayer.handCards.some(card => card.type === 'dodge');
  
  if (hasDodge) {
    console.log(`${opponentPlayer.name}，您受到了杀的攻击，是否出闪？`);
    console.log('1. 出闪');
    console.log('2. 不出闪，承受伤害');
    
    const choice = await askQuestion('请输入选项（1-2）：');
    
    if (choice === '1') {
      // 选择出闪
      await handleUseDodge();
    } else {
      // 不出闪，承受伤害
      const damageResult = game.dealDamage();
      console.log(damageResult.message);
      console.log(game.getGameStatus());
    }
  } else {
    // 对手没有闪，直接承受伤害
    console.log(`${opponentPlayer.name} 没有闪，只能承受伤害！`);
    const damageResult = game.dealDamage();
    console.log(damageResult.message);
    console.log(game.getGameStatus());
  }
}

// 处理出闪操作
async function handleUseDodge(): Promise<void> {
  const opponentPlayer = game.getOpponentPlayer();
  
  // 选择要出的闪
  console.log(`${opponentPlayer.name}，请选择要出的闪：`);
  opponentPlayer.handCards.forEach((card, index) => {
    if (card.type === 'dodge') {
      console.log(`${index + 1}. ${card}`);
    }
  });
  
  const cardChoice = await askQuestion('请输入闪的编号：');
  const cardIndex = parseInt(cardChoice) - 1;
  
  if (isNaN(cardIndex) || cardIndex < 0 || cardIndex >= opponentPlayer.handCards.length) {
    console.log('无效的卡牌编号！');
    // 默认不出闪，承受伤害
    const damageResult = game.dealDamage();
    console.log(damageResult.message);
    console.log(game.getGameStatus());
    return;
  }
  
  const card = opponentPlayer.handCards[cardIndex];
  if (!card || card.type !== 'dodge') {
    console.log('您选择的不是闪！');
    // 默认不出闪，承受伤害
    const damageResult = game.dealDamage();
    console.log(damageResult.message);
    console.log(game.getGameStatus());
    return;
  }
  
  // 出闪
  opponentPlayer.playCard(cardIndex); // 从手牌中移除
  console.log(`${opponentPlayer.name} 出闪躲避了伤害！`);
}

// 处理使用桃
async function handleUsePeach(): Promise<void> {
  const currentPlayer = game.getCurrentPlayer();
  
  // 检查是否有桃
  const peachCards = currentPlayer.handCards.filter(card => card.type === 'peach');
  if (peachCards.length === 0) {
    console.log('您没有桃可以使用！');
    await askQuestion('按回车键继续...');
    return;
  }
  
  // 检查是否需要使用桃
  if (currentPlayer.hp >= currentPlayer.maxHp) {
    console.log('您的体力已经是满的了，不需要使用桃！');
    await askQuestion('按回车键继续...');
    return;
  }
  
  // 选择要使用的桃
  console.log('请选择要使用的桃：');
  currentPlayer.handCards.forEach((card, index) => {
    if (card.type === 'peach') {
      console.log(`${index + 1}. ${card}`);
    }
  });
  
  const cardChoice = await askQuestion('请输入桃的编号：');
  const cardIndex = parseInt(cardChoice) - 1;
  
  if (isNaN(cardIndex) || cardIndex < 0 || cardIndex >= currentPlayer.handCards.length) {
    console.log('无效的卡牌编号！');
    await askQuestion('按回车键继续...');
    return;
  }
  
  const card = currentPlayer.handCards[cardIndex];
  if (!card || card.type !== 'peach') {
    console.log('您选择的不是桃！');
    await askQuestion('按回车键继续...');
    return;
  }
  
  // 使用桃
  currentPlayer.playCard(cardIndex); // 从手牌中移除
  const result = game.usePeach();
  console.log(result.message);
  console.log(game.getGameStatus());
  await askQuestion('按回车键继续...');
}

// 弃牌阶段
async function discardPhase(): Promise<void> {
  const currentPlayer = game.getCurrentPlayer();
  const discardResult = game.discardPhase();
  
  console.log(discardResult.message);
  
  if (discardResult.needDiscard && discardResult.excessCards) {
    let discardedCount = 0;
    
    while (discardedCount < discardResult.excessCards) {
      console.log(`还需要弃牌 ${discardResult.excessCards - discardedCount} 张`);
      showHandCards(currentPlayer);
      
      const cardChoice = await askQuestion('请输入要弃的牌编号：');
      const cardIndex = parseInt(cardChoice) - 1;
      
      if (isNaN(cardIndex) || cardIndex < 0 || cardIndex >= currentPlayer.handCards.length) {
        console.log('无效的卡牌编号，请重新输入！');
        continue;
      }
      
      // 弃牌
      const discardedCard = currentPlayer.discardCard(cardIndex);
      if (discardedCard) {
        game.deck.discardCard(discardedCard);
        console.log(`弃掉了：${discardedCard}`);
        discardedCount++;
      }
    }
  }
  
  console.log(game.getGameStatus());
  await askQuestion('按回车键继续...');
}

// 游戏主函数
async function main(): Promise<void> {
  showWelcome();
  
  // 初始化游戏
  game = new SanGuoShaGame();
  game.initialize();
  
  console.log('游戏初始化完成！');
  console.log(game.getGameStatus());
  await askQuestion('按回车键开始游戏...');
  
  // 开始游戏循环
  let gameRunning = true;
  while (gameRunning) {
    gameRunning = await playTurn();
  }
  
  // 游戏结束
  console.log('\n=== 游戏结束 ===');
  if (game.winner) {
    console.log(`获胜者是：${game.winner.name}！`);
  }
  console.log(`最终状态：`);
  console.log(game.getGameStatus());
  
  // 关闭命令行接口
  rl.close();
}

// 启动游戏
main().catch((error) => {
  console.error('游戏出错：', error);
  rl.close();
});
