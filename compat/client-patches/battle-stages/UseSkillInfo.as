package com.robot.core.info.fightInfo.attack
{
   import flash.utils.IDataInput;

   public class UseSkillInfo
   {

      private var _firstAttackInfo:AttackValue;

      private var _secondAttackInfo:AttackValue;

      public function UseSkillInfo(param1:IDataInput)
      {
         super();
         this._firstAttackInfo = new AttackValue(param1);
         this._secondAttackInfo = new AttackValue(param1);
         // KOSE 的可选尾部保存先手出招后双方的六项能力等级。
         if(param1.bytesAvailable == 13 && param1.readUnsignedByte() == 1)
         {
            this._firstAttackInfo.actionBattleLv = [readBattleLv(param1),readBattleLv(param1)];
            this._secondAttackInfo.actionBattleLv = [this._secondAttackInfo.battleLv,this._firstAttackInfo.battleLv];
         }
      }

      private static function readBattleLv(input:IDataInput) : Array
      {
         var levels:Array = [];
         for(var i:int = 0; i < 6; i++)
         {
            levels.push(input.readByte());
         }
         return levels;
      }

      public function get firstAttackInfo() : AttackValue
      {
         return this._firstAttackInfo;
      }

      public function get secondAttackInfo() : AttackValue
      {
         return this._secondAttackInfo;
      }
   }
}
