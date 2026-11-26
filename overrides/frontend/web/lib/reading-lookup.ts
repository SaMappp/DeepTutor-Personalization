// SPDX-License-Identifier: Apache-2.0
// Modified by SaMappp for inline reading lookup; see NOTICE.
export const QUICK_TRANSLATION_LIMIT = 480;
const ENGLISH_WORD = /[a-zA-Z][a-zA-Z]*(?:['’\-][a-zA-Z]+)*/g;

export interface LookupMeaning {
  translation: string;
  note?: string;
  ambiguous?: boolean;
}

const courseTerms: Record<string, Record<string, string>> = {
  algebra: {
    basis: "基",
    bases: "基（basis 的复数）",
    span: "张成；作名词时指张成空间",
    spans: "张成",
    spanning: "张成",
    "linear span": "线性张成空间",
    rank: "秩",
    nullity: "零化度（零空间的维数）",
    kernel: "核（映到零向量的向量所组成的空间）",
    image: "像（线性映射的输出构成的空间）",
    range: "值域（线性映射的像）",
    "linear combination": "线性组合",
    "linearly independent": "线性无关",
    "linear independence": "线性无关性",
    "linearly dependent": "线性相关",
    "linear dependence": "线性相关性",
    "row echelon form": "行阶梯形",
    "reduced row echelon form": "简化行阶梯形",
    pivot: "主元",
    "free variable": "自由变量",
    "leading entry": "首个非零元",
    "elementary row operation": "初等行变换",
    "column space": "列空间",
    "row space": "行空间",
    "null space": "零空间",
    "vector space": "向量空间",
    subspace: "子空间",
    "identity matrix": "单位矩阵",
    transpose: "转置",
    "linear map": "线性映射",
    "linear transformation": "线性变换",
    transformation: "变换",
    determinant: "行列式",
    eigenvalue: "特征值",
    eigenvector: "特征向量",
    eigenspace: "特征空间",
    invertible: "可逆",
    singular: "奇异的（矩阵不可逆）",
    orthogonal: "正交",
    orthonormal: "标准正交",
    projection: "投影",
    dimension: "维数",
    homogeneous: "齐次的",
    "dot product": "点积",
    "inner product": "内积",
    "augmented matrix": "增广矩阵",
    "coefficient matrix": "系数矩阵",
    "standard basis": "标准基",
    "change of basis": "换基",
    "gaussian elimination": "高斯消元法",
    "square matrix": "方阵",
    "diagonal matrix": "对角矩阵",
    diagonalizable: "可对角化",
    multiplicity: "重数",
  },
  calculus: {
    limit: "极限",
    "one-sided limit": "单侧极限",
    continuity: "连续性",
    continuous: "连续的",
    derivative: "导数",
    differentiation: "求导",
    differentiate: "对……求导",
    differentiable: "可微（单变量情形下可导）",
    integration: "积分运算",
    integrable: "可积的",
    integral: "积分",
    "definite integral": "定积分",
    "indefinite integral": "不定积分",
    "improper integral": "反常积分（广义积分）",
    antiderivative: "原函数",
    "chain rule": "链式法则",
    "mean value theorem": "中值定理",
    "fundamental theorem of calculus": "微积分基本定理",
    "critical point": "临界点",
    "inflection point": "拐点",
    concave: "凹的（注意课件中 concave up/down 的方向）",
    convex: "凸的",
    asymptote: "渐近线",
    convergence: "收敛",
    convergent: "收敛的",
    divergence: "发散",
    divergent: "发散的",
    sequence: "数列",
    series: "级数",
    "power series": "幂级数",
    "partial derivative": "偏导数",
    gradient: "梯度",
    "rate of change": "变化率",
    "with respect to": "关于；对……而言",
    "tangent line": "切线",
    "secant line": "割线",
    slope: "斜率",
    "integration by parts": "分部积分",
    substitution: "换元",
    "riemann sum": "黎曼和",
    "local maximum": "局部极大值",
    "local minimum": "局部极小值",
    "taylor series": "泰勒级数",
    "radius of convergence": "收敛半径",
  },
  python: {
    return: "返回（把结果交回调用处）",
    returns: "返回（把结果交回调用处）",
    "return value": "返回值",
    "return statement": "return 语句（结束当前函数调用）",
    scope: "作用域（名字可见的范围）",
    "local scope": "局部作用域",
    "global scope": "全局作用域",
    "local variable": "局部变量",
    "global variable": "全局变量",
    parameter: "形参（定义函数时写的名字）",
    argument: "实参（调用时传入的值或表达式）",
    "keyword argument": "关键字实参",
    "positional argument": "位置实参",
    function: "函数",
    call: "调用",
    invocation: "调用",
    string: "字符串",
    integer: "整数",
    float: "浮点数",
    boolean: "布尔值",
    list: "列表",
    tuple: "元组",
    dictionary: "字典（键值映射）",
    mutable: "可变的",
    immutable: "不可变的",
    assignment: "赋值",
    expression: "表达式",
    statement: "语句",
    indentation: "缩进",
    loop: "循环",
    iteration: "迭代",
    iterable: "可迭代对象",
    iterator: "迭代器",
    slice: "切片",
    slicing: "切片操作",
    index: "索引（序列中的位置）",
    exception: "异常",
    "raise an exception": "引发异常",
    module: "模块",
    import: "导入",
    append: "追加到末尾",
    "list comprehension": "列表推导式",
    unpacking: "解包",
    aliasing: "别名引用（不同名字引用同一对象）",
    recursion: "递归",
    "base case": "递归终止条件",
    traceback: "异常回溯",
    "control flow": "控制流",
    "conditional statement": "条件语句",
    "data type": "数据类型",
    "type conversion": "类型转换",
    "default parameter": "带默认值的形参",
    "nested loop": "嵌套循环",
    "in place": "原地（直接修改原对象）",
  },
};

const courseSignals: ReadonlyArray<readonly [string, RegExp]> = [
  ["algebra", /\b(?:linear algebra|matrix|matrices|vectors?|eigen\w*|la[\s_-]*\d+)\b|线性代数|线代/gi],
  ["calculus", /\b(?:calculus|derivatives?|integration|differential|riemann|antiderivatives?)\b|微积分|高等数学|高数/gi],
  ["python", /\b(?:python|eng[\s_-]*2002|programming|tuples?|def|elif|indentation)\b|程序设计|编程/gi],
];

const commonTerms: Record<string, string> = {
  "if and only if": "当且仅当",
  "such that": "使得；满足……",
  "subject to": "受……约束；满足……条件",
  "without loss of generality": "不失一般性",
  "for each": "对于每一个",
  "at least": "至少",
  "at most": "至多",
  "in terms of": "用……表示；从……角度",
  "with respect to": "关于；对……而言",
  respectively: "分别地（按前面给出的顺序）",
  arbitrary: "任意的",
  sufficient: "充分的",
  necessary: "必要的",
  equivalent: "等价的；等效的",
  denote: "表示；记作",
  implies: "蕴含；意味着",
  satisfy: "满足",
  corresponding: "对应的",
};

export function lookupKey(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\u00ad/g, "")
    .replace(/[‐‑]/g, "-")
    .replace(/’/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[("'\[]+|[.!?,:;"')\]]+$/g, "");
}

export function isEnglishSelection(text: string) {
  return /[a-zA-Z]{2,}/.test(text) && !/\p{Script=Han}/u.test(text);
}

export function wordAtTextOffset(text: string, offset: number) {
  for (const match of text.matchAll(ENGLISH_WORD)) {
    const end = match.index + match[0].length;
    if (match.index <= offset && offset <= end && match[0].length > 1) {
      return { text: match[0], start: match.index, end };
    }
    if (match.index > offset) break;
  }
  return null;
}

export function courseMeaning(text: string, nearby: string, title: string): LookupMeaning | null {
  const key = lookupKey(text);
  const ranked = courseSignals
    .map(([course, signals]) => ({
      course,
      score: new Set(nearby.match(signals)?.map((match) => match.toLowerCase())).size
        + (title.match(signals)?.length ?? 0) * 3,
    }))
    .sort((a, b) => b.score - a.score);
  if (ranked[0].score > ranked[1].score) {
    const meaning = courseTerms[ranked[0].course][key];
    if (typeof meaning === "string") return { translation: meaning };
  }
  const meaning = commonTerms[key];
  return typeof meaning === "string" ? { translation: meaning } : null;
}

type Dictionary = Record<string, string>;
const shards = new Map<string, Promise<Dictionary>>();

export async function localDictionaryMeaning(text: string): Promise<LookupMeaning | null> {
  const key = lookupKey(text);
  if (!/^[a-z][a-z0-9' -]{0,62}$/.test(key)) return null;
  const letter = key[0];
  let shard = shards.get(letter);
  if (!shard) {
    // The static URL contains only the first letter. The word stays in memory.
    shard = fetch(`/reading-dictionary/${letter}.json`)
      .then((response) => response.ok ? response.json() as Promise<Dictionary> : {})
      .catch(() => {
        shards.delete(letter);
        return {};
      });
    shards.set(letter, shard);
  }
  const value = (await shard)[key];
  return typeof value === "string"
    ? { translation: value, ambiguous: value.includes("；") }
    : null;
}
