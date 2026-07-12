import type { CoachInput, CoachOutput, CoachProvider } from './CoachProvider';
export class RuleBasedCoachProvider implements CoachProvider {
  async generateSummary({ candidate }: CoachInput): Promise<CoachOutput> {
    if (candidate.overshootRate > 0.25)
      return {
        title: '先练停止，再追求速度',
        summary: '过冲与反向修正偏多，建议降低节奏，确认第一次停点。',
        drills: ['中小角度停止训练', '保持当前灵敏度完成稳定性组'],
      };
    if (candidate.undershootRate > 0.25)
      return {
        title: '扩大第一次移动幅度',
        summary: '欠冲信号较明显，大角度目标需要多次同向补偿。',
        drills: ['大角度切换', '低节奏首发控制'],
      };
    if (candidate.pathEfficiency < 0.75)
      return {
        title: '让轨迹更直接',
        summary: '反应不慢，但移动路径仍有较多无效距离。',
        drills: ['直线到点练习', '关闭实时统计专注轨迹'],
      };
    return {
      title: '保持设置，训练稳定性',
      summary: '当前没有单一明显短板，优先通过复测确认趋势。',
      drills: ['30 球挑战', '随机间隔反应训练'],
    };
  }
}
