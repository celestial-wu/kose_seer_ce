"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PacketNoteUseSkill = void 0;
const BaseProto_1 = require("../../../../../shared/proto/base/BaseProto");
const CommandID_1 = require("../../../../../shared/protocol/CommandID");
const NoteUseSkillRspProto_1 = require("../../../../../shared/proto/packets/rsp/battle/NoteUseSkillRspProto");
/**
 * 使用技能通知包
 * CMD 2505
 */
class PacketNoteUseSkill extends BaseProto_1.BaseProto {
    _data;
    constructor(firstAttack, secondAttack, protocol = 'kose', firstActionBattleLv) {
        super(CommandID_1.CommandID.NOTE_USE_SKILL);
        const proto = new NoteUseSkillRspProto_1.NoteUseSkillRspProto();
        proto.setFirstAttack(firstAttack);
        proto.setSecondAttack(secondAttack);
        this._data = proto.serialize(protocol);
        if (protocol === 'kose' && firstActionBattleLv) {
            // 可选尾部扩展：版本号、先手六项等级、后手六项等级，均取自先手出招后。
            const frame = Buffer.alloc(13);
            frame[0] = 1;
            for (const [side, levels] of firstActionBattleLv.entries()) {
                for (let stat = 0; stat < 6; stat++) {
                    frame.writeInt8(levels[stat] ?? 0, 1 + side * 6 + stat);
                }
            }
            this._data = Buffer.concat([this._data, frame]);
        }
    }
    serialize() {
        return this._data;
    }
}
exports.PacketNoteUseSkill = PacketNoteUseSkill;
//# sourceMappingURL=PacketNoteUseSkill.js.map