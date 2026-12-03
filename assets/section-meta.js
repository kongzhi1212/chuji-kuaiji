/* 分章分节题库的章节结构：每个小节覆盖 knowledge.js 中对应章节的哪些考点 */
window.SECTION_META = {
  shiwu: {
    1: {
      sections: [
        { no: 1, title: "会计基本假设与会计基础", pointRange: [0, 1] },
        { no: 2, title: "会计信息质量要求", pointRange: [2, 2] },
        { no: 3, title: "会计要素与计量属性", pointRange: [3, 3] }
      ]
    },
    2: {
      sections: [
        { no: 1, title: "借贷记账法与会计凭证", pointRange: [0, 1] },
        { no: 2, title: "会计账簿与错账更正", pointRange: [2, 2] },
        { no: 3, title: "财产清查与账务处理程序", pointRange: [3, 4] }
      ]
    },
    3: {
      sections: [
        { no: 1, title: "交易性金融资产", pointRange: [0, 0] },
        { no: 2, title: "应收款项与坏账准备", pointRange: [1, 2] },
        { no: 3, title: "存货确认与发出计价", pointRange: [3, 4] }
      ]
    },
    4: {
      sections: [
        { no: 1, title: "固定资产取得与折旧", pointRange: [0, 1] },
        { no: 2, title: "固定资产处置与无形资产", pointRange: [2, 3] },
        { no: 3, title: "长期股权投资", pointRange: [4, 4] }
      ]
    },
    5: {
      sections: [
        { no: 1, title: "短期借款与应付职工薪酬", pointRange: [0, 1] },
        { no: 2, title: "应交税费", pointRange: [2, 3] },
        { no: 3, title: "其他流动负债", pointRange: [4, 4] }
      ]
    },
    6: {
      sections: [
        { no: 1, title: "所有者权益构成与资本公积", pointRange: [0, 1] },
        { no: 2, title: "盈余公积", pointRange: [2, 3] },
        { no: 3, title: "利润分配与未分配利润", pointRange: [4, 4] }
      ]
    },
    7: {
      sections: [
        { no: 1, title: "收入确认五步法与时段履约", pointRange: [0, 1] },
        { no: 2, title: "合同成本", pointRange: [2, 2] },
        { no: 3, title: "利润构成与所得税费用", pointRange: [3, 4] }
      ]
    },
    8: {
      sections: [
        { no: 1, title: "资产负债表", pointRange: [0, 1] },
        { no: 2, title: "利润表与现金流量表", pointRange: [2, 3] },
        { no: 3, title: "所有者权益变动表与附注", pointRange: [4, 4] }
      ]
    },
    9: {
      sections: [
        { no: 1, title: "成本项目与辅助生产费用", pointRange: [0, 1] },
        { no: 2, title: "完工产品与在产品分配", pointRange: [2, 3] },
        { no: 3, title: "产品成本计算方法", pointRange: [4, 4] }
      ]
    },
    10: {
      sections: [
        { no: 1, title: "政府会计体系与平行记账", pointRange: [0, 0] },
        { no: 2, title: "政府会计要素与核算基础", pointRange: [1, 2] },
        { no: 3, title: "政府财务报告与决算报告", pointRange: [3, 3] }
      ]
    }
  },
  jingji: {
    1: {
      sections: [
        { no: 1, title: "法律关系与法律事实", pointRange: [0, 0] },
        { no: 2, title: "法律主体与法律责任", pointRange: [1, 2] },
        { no: 3, title: "仲裁、民事诉讼与诉讼时效", pointRange: [3, 4] }
      ]
    },
    2: {
      sections: [
        { no: 1, title: "会计年度与记账本位币", pointRange: [0, 0] },
        { no: 2, title: "会计凭证、账簿与会计档案", pointRange: [1, 2] },
        { no: 3, title: "会计监督、回避与法律责任", pointRange: [3, 4] }
      ]
    },
    3: {
      sections: [
        { no: 1, title: "银行结算账户与票据权利", pointRange: [0, 1] },
        { no: 2, title: "票据时效与支票", pointRange: [2, 3] },
        { no: 3, title: "银行卡与其他结算方式", pointRange: [4, 4] }
      ]
    },
    4: {
      sections: [
        { no: 1, title: "税法要素与增值税税率", pointRange: [0, 1] },
        { no: 2, title: "增值税计算与进项抵扣", pointRange: [2, 3] },
        { no: 3, title: "消费税", pointRange: [4, 4] }
      ]
    },
    5: {
      sections: [
        { no: 1, title: "企业所得税税率与扣除", pointRange: [0, 1] },
        { no: 2, title: "亏损弥补与综合所得", pointRange: [2, 3] },
        { no: 3, title: "个税扣除与专项附加扣除", pointRange: [4, 5] }
      ]
    },
    6: {
      sections: [
        { no: 1, title: "房产税与契税", pointRange: [0, 1] },
        { no: 2, title: "土地增值税与印花税", pointRange: [2, 3] },
        { no: 3, title: "其他财产行为税", pointRange: [4, 4] }
      ]
    },
    7: {
      sections: [
        { no: 1, title: "税务管理与税款征收", pointRange: [0, 1] },
        { no: 2, title: "滞纳金与税收保全", pointRange: [2, 3] },
        { no: 3, title: "税务争议处理", pointRange: [4, 4] }
      ]
    },
    8: {
      sections: [
        { no: 1, title: "劳动合同订立与试用期", pointRange: [0, 1] },
        { no: 2, title: "工时、加班与经济补偿", pointRange: [2, 3] },
        { no: 3, title: "违法解除与社会保险", pointRange: [4, 5] }
      ]
    }
  }
};
