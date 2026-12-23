(function () {
  const { R, T, H, EQ, D, W, NOTE, TABLE, MC, MS, NUM, DER } = Course.h;

  Course.module({
    id: 'm1', n: 1, title: '论文的记号与语言', short: '记号与语言', en: 'Notation and the language of papers', hours: '2.5 h',
    targets: [
      { id: '1a', text: '集合与函数记号：$\\in,\\subseteq,\\cup,\\cap,\\setminus,\\times$、集合构造式 $\\{x : P(x)\\}$、$f:\\mathcal{X}\\to\\mathcal{Y}$、$x\\mapsto f(x)$、复合 $\\circ$、像与原像、$[n]$' },
      { id: '1b', text: '量词与逻辑：$\\forall,\\exists,\\Rightarrow,\\iff$、s.t.、iff、w.l.o.g.、i.e./e.g.；把带量词的句子译成中文，并看出量词顺序改变了什么' },
      { id: '1c', text: '$\\sum/\\prod$ 与指标操作：移出常数、拆分、交换次序（含三角范围）、$\\log$ 把 $\\prod$ 变 $\\sum$；$x_{1:T}$、$x_{<t}$、$x_{-i}$' },
      { id: '1d', text: '$\\arg\\max$ 与 $\\max$、$\\sup/\\inf$、指示函数 $\\mathbb{1}[\\cdot]$、$[x]_+$、$\\operatorname{sign}$、取整；$:=$、$\\triangleq$、$\\equiv$ 的区别' },
      { id: '1e', text: '渐近记号 $O,\\Omega,\\Theta,o,\\tilde O$ 及“哪个变量趋于哪里”；$\\sim$ 与 $\\approx$ 的多重含义' },
      { id: '1f', text: '读定理/引理/假设/证明梗概：假设→结论、充分与必要、up to constants、with high probability、almost surely' },
    ],
    units: [
      /* ------------------------------------------------------------------ 1.1 */
      {
        id: '1.1', title: '集合与函数', en: 'Sets and maps', min: 20, t: ['1a'],
        blocks: [
          T`论文开头的 Notation 段几乎只用下面这些记号。左列读出声，右列是它在 ML 论文里最常见的用途。`,
          TABLE(['记号', '读作', '含义 / 常见用法'], [
            [R`$x\in\mathcal{X}$`, 'x in script X', R`属于；$\mathcal{X}$ 常是输入空间`],
            [R`$A\subseteq B$`, 'A is a subset of B', R`子集（可相等）。$\subset$ 有人指真子集，有人不区分`],
            [R`$A\cup B,\ A\cap B$`, 'union, intersection', R`并、交；$\bigcup_{i=1}^n A_i$ 是多个集合的并`],
            [R`$A\setminus B$`, 'A minus B', R`差集：在 $A$ 中且不在 $B$ 中，如 $\mathcal{V}\setminus\{y\}$`],
            [R`$A\times B$`, 'A cross B', R`笛卡尔积：有序对 $(a,b)$ 的集合；$\mathbb{R}^n=\mathbb{R}\times\cdots\times\mathbb{R}$`],
            [R`$|A|$`, 'cardinality of A', R`元素个数，如词表大小 $|\mathcal{V}|$`],
            [R`$[n]$`, 'the set one to n', R`$\{1,\dots,n\}$；$i\in[n]$ 就是“$i=1,\dots,n$”`],
            [R`$\{x\in A : P(x)\}$`, 'the set of x in A such that P of x', R`集合构造式；冒号也可写成竖线 $\{x\mid P(x)\}$`],
            [R`$\emptyset,\ 2^A$`, 'empty set, power set of A', R`空集；$A$ 的全体子集`],
          ]),
          T`函数记号：

- $f:\mathcal{X}\to\mathcal{Y}$ 是**类型声明**：定义域 $\mathcal{X}$（domain），陪域 $\mathcal{Y}$（codomain）。
- $x\mapsto x^2$ 读作 "x maps to x squared"，给出规则而不给名字。$f(\cdot)$ 中的 $\cdot$ 是参数占位符。
- [[复合|composition]] $(g\circ f)(x)=g(f(x))$：**先 $f$ 后 $g$**，从右往左读。深度网络 $f=f_L\circ\cdots\circ f_1$。
- [[像|image]] $f(A)=\{f(x):x\in A\}$；[[原像|preimage]] $f^{-1}(B)=\{x: f(x)\in B\}$。原像**不要求 $f$ 可逆**——$f^{-1}(\{1\})$ 就是“被分到第 1 类的所有输入”。`,
          D(R`⟦S:\Delta^{K-1}⟧ ⟦def::=⟧ \big\{\, ⟦el:p\in\mathbb{R}^{K}⟧ ⟦st::⟧ ⟦nn:p_k\ge 0\ \ \forall k\in[K]⟧,\ ⟦sum:\textstyle\sum_{k=1}^{K} p_k = 1⟧ \,\big\}`, {
            S: [R`[[概率单纯形|probability simplex]]`, R`集合，$\subseteq\mathbb{R}^K$`, 'the probability simplex, Delta K minus one', R`所有 $K$ 类离散分布构成的集合。上标 $K-1$ 是它的维数：$K$ 个数受 1 个等式约束`],
            def: [R`定义号`, '—', 'is defined as', R`引入新名字`],
            el: [R`元素的类型声明`, R`$p$ 是 $K$ 维向量`, 'p in R K', R`先说元素“住在哪里”，再加条件筛选`],
            st: [R`冒号 = such that`, '—', 'such that', R`冒号后面是筛选条件，逗号表示“且”`],
            nn: [R`非负约束`, R`$K$ 个不等式`, 'p k at least zero for all k in one to K', R`$\forall k$ 写在后面也是全称量词`],
            sum: [R`归一化约束`, R`1 个等式`, 'sum of p k equals one', R`概率和为 1`],
          }, {
            say: 'Delta K minus one is defined as the set of p in R K such that p k is at least zero for all k, and the p k sum to one.',
            gist: R`分类器的输出类型常写成 $f_\theta:\mathcal{X}\to\Delta^{K-1}$；softmax 就是一个映射 $\mathbb{R}^K\to\Delta^{K-1}$（实际落在内部，每个分量严格 $>0$）。`,
          }),
          MC({
            k: '读式', q: R`$f = f_L\circ f_{L-1}\circ\cdots\circ f_1$。输入 $x$ 最先经过哪个函数？`,
            o: [R`$f_1$`, R`$f_L$`, R`同时经过全部`, R`取决于 $L$ 的奇偶`],
            a: 0, e: R`$(g\circ f)(x)=g(f(x))$，复合从右往左作用：$f(x)=f_L(\cdots f_2(f_1(x)))$。`,
          }),
          MC({
            k: '类型', q: R`$\mathcal{D}=\{(x_i,y_i)\}_{i=1}^{N}\subseteq\mathcal{X}\times\mathcal{Y}$。$\mathcal{D}$ 的一个元素是什么？`,
            o: [R`一个有序对：输入与对应标签`, R`一个输入 $x_i$`, R`一个函数 $\mathcal{X}\to\mathcal{Y}$`, R`$N$ 个标签组成的向量`],
            a: 0, e: R`$\mathcal{X}\times\mathcal{Y}$ 的元素是有序对 $(x,y)$。数据集就是这个积空间的一个（有限）子集。严格说重复样本要用多重集，论文通常不在意。`,
          }),
          NUM({
            k: '计算', q: R`$\big|\{(i,j)\in[4]\times[4] : i<j\}\big|$ 等于多少？`,
            a: 6, tol: 0, e: R`$[4]\times[4]$ 有 16 个有序对，去掉 $i=j$ 的 4 个，剩下 12 个中一半满足 $i<j$：$\binom{4}{2}=6$。`,
          }),
          MC({
            k: '概念', q: R`分类器 $h:\mathcal{X}\to[K]$。$h^{-1}(\{3\})$ 是什么？`,
            o: [R`所有被预测为第 3 类的输入组成的集合`, R`$h$ 的反函数在 3 处的值`, R`只有当 $h$ 可逆时才有定义`, R`第 3 个样本`],
            a: 0, e: R`作用在**集合**上的 $h^{-1}(\cdot)$ 是原像，对任何函数都有定义。$h$ 显然不可逆（很多输入对应同一类）。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ 1.2 */
      {
        id: '1.2', title: '量词与逻辑', en: 'Quantifiers and logic', min: 20, t: ['1b'],
        blocks: [
          TABLE(['记号 / 缩写', '读作', '含义'], [
            [R`$\forall$`, 'for all', '对所有'],
            [R`$\exists,\ \exists!$`, 'there exists, there exists a unique', '存在、存在唯一'],
            [R`$A\Rightarrow B$`, 'A implies B', R`若 $A$ 则 $B$；$A$ 是 $B$ 的充分条件`],
            [R`$A\iff B$`, 'A if and only if B', R`互为充要；缩写 iff`],
            [R`$\neg,\ \wedge,\ \vee$`, 'not, and, or', R`非、且、或（$\vee$ 是可兼或）`],
            ['s.t.', 'such that / subject to', '“使得”；优化问题里是“约束条件为”'],
            ['i.e. / e.g.', 'that is / for example', '“即”（等价改写）/“例如”（举一例，不穷尽）'],
            ['w.l.o.g.', 'without loss of generality', '“不失一般性”，见 1.7'],
          ]),
          T`**量词顺序决定意思**。从左往右读，后面的量可以依赖前面的量：

- $\forall x\ \exists\theta:\ \ell(\theta;x)=0$ —— 对每个样本，都能找到一个（可能不同的）$\theta$ 拟合它。很弱。
- $\exists\theta\ \forall x:\ \ell(\theta;x)=0$ —— 存在**同一个** $\theta$ 拟合所有样本（插值）。很强。

否定时量词互换、条件取反：$\neg(\forall x\,P(x)) \iff \exists x\,\neg P(x)$。“不是所有样本损失都 $\le c$” = “存在某个样本损失 $>c$”。`,
          D(R`⟦name:f\ \text{is}\ L\text{-Lipschitz}⟧ \ ⟦iff:\iff⟧\ ⟦all:\forall x,y\in\mathcal{X}⟧:\ ⟦lhs:\|f(x)-f(y)\|⟧ ⟦le:\le⟧ ⟦L:L⟧\,⟦rhs:\|x-y\|⟧`, {
            name: [R`被定义的性质`, R`关于 $f$ 的命题`, 'f is L Lipschitz', R`形容词式定义：给一个函数贴标签`],
            iff: [R`充要`, R`定义中的“当且仅当”`, 'if and only if', R`定义里作者常只写 “if”，但含义总是 iff`],
            all: [R`全称量词`, R`$x,y$ 是哑变量`, 'for all x and y in script X', R`不等式必须对**每一对**点都成立`],
            lhs: [R`输出的距离`, R`标量 $\ge0$`, 'the norm of f of x minus f of y', R`输出变化量`],
            le: [R`不等号`, '—', 'is at most', R`整个定义的骨架是一个界`],
            L: [R`Lipschitz 常数`, R`标量 $\ge 0$，**不依赖** $x,y$`, 'L', R`它在 $\forall$ 之外（写在名字里），所以对所有点共用一个`],
            rhs: [R`输入的距离`, R`标量`, 'the norm of x minus y', R`输入变化量`],
          }, {
            say: 'f is L-Lipschitz if and only if, for all x and y in script X, the norm of f of x minus f of y is at most L times the norm of x minus y.',
            gist: R`“输出变化不超过输入变化的 $L$ 倍”。“$f$ is Lipschitz”（不带 $L$）= $\exists L\ \forall x,y$。若写成 $\forall x,y\ \exists L$ 就毫无约束——任何函数都满足。`,
          }),
          NOTE('paper', R`数学定义的标准句式是 “We say $f$ is *$L$-smooth* **if** …”，斜体或加粗的词是被定义的词，这里的 **if** 读作 iff。定理里的 **if** 才只是单向的。`),
          MC({
            k: '翻译', q: R`哪个式子说的是“存在一组参数，在所有训练样本上损失都为 0”？`,
            o: [R`$\exists\theta\ \forall i\in[N]:\ \ell_i(\theta)=0$`, R`$\forall i\in[N]\ \exists\theta:\ \ell_i(\theta)=0$`, R`$\forall\theta\ \exists i:\ \ell_i(\theta)=0$`, R`$\exists i\ \forall\theta:\ \ell_i(\theta)=0$`],
            a: 0, e: R`“同一组参数”要求 $\theta$ 在外层先选定，然后对所有 $i$ 成立。$\forall i\ \exists\theta$ 允许每个样本用不同的 $\theta$。`,
          }),
          MC({
            k: '逻辑', q: R`命题 “$\forall i:\ \|g_i\|\le G$” 的否定是？`,
            o: [R`$\exists i:\ \|g_i\|> G$`, R`$\forall i:\ \|g_i\|> G$`, R`$\exists i:\ \|g_i\|\le G$`, R`$\forall i:\ \|g_i\|\ge G$`],
            a: 0, e: R`$\neg\forall = \exists\neg$；$\neg(\le)$ 是 $>$。只要有一个梯度超过 $G$，“所有梯度有界”就不成立。`,
          }),
          MC({
            k: '翻译', q: R`$$\forall \epsilon>0\ \ \exists N\ \ \forall n\ge N:\ \ |\hat\mu_n-\mu|<\epsilon$$ 中 $N$ 可以依赖什么？`,
            o: [R`可以依赖 $\epsilon$，不能依赖 $n$`, R`可以依赖 $n$`, R`什么都不能依赖`, R`可以依赖 $\epsilon$ 和 $n$`],
            a: 0, e: R`量词从左往右：$N$ 在 $\epsilon$ 之后被选，所以可依赖 $\epsilon$（要求越严，$N$ 越大）；$n$ 在 $N$ 之后才出现。这就是收敛 $\hat\mu_n\to\mu$ 的定义。`,
          }),
          MC({
            k: '缩写', q: R`论文写 “common activations, e.g., ReLU and tanh”。作者的意思是？`,
            o: [R`举例，不止这两个`, R`恰好就是这两个`, R`这两个是等价的`, R`排除这两个`],
            a: 0, e: R`e.g. = *exempli gratia*，“例如”；i.e. = *id est*，“即”，是等价改写、穷尽的。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ 1.3 */
      {
        id: '1.3', title: '求和、求积与指标操作', en: 'Manipulating sums and products', min: 25, t: ['1c'],
        blocks: [
          T`论文推导里 80% 的“跳步”是下面几条规则。看到一步看不懂，先逐条试：`,
          TABLE(['规则', '式子', '条件 / 陷阱'], [
            ['移出常数', R`$\sum_i c\,a_i = c\sum_i a_i$`, R`$c$ 不含 $i$`],
            ['拆分', R`$\sum_i (a_i+b_i)=\sum_i a_i+\sum_i b_i$`, '—'],
            ['交换次序', R`$\sum_i\sum_j a_{ij}=\sum_j\sum_i a_{ij}$`, R`有限和总成立；范围相互依赖时要改写范围`],
            ['可分离', R`$\sum_i\sum_j a_i b_j=\big(\sum_i a_i\big)\big(\sum_j b_j\big)$`, R`被加项是“只含 $i$”×“只含 $j$”`],
            ['log 化积为和', R`$\log\prod_i p_i=\sum_i\log p_i$`, R`$p_i>0$`],
            ['积里的常数', R`$\prod_{i=1}^{n} c\,a_i = c^{\,n}\prod_i a_i$`, R`**是 $c^n$ 不是 $c$**`],
            ['三角范围', R`$\sum_{t=1}^{T}\sum_{s=1}^{t}a_{ts}=\sum_{s=1}^{T}\sum_{t=s}^{T}a_{ts}$`, R`同一组 $(s,t)$：$1\le s\le t\le T$`],
          ]),
          T`序列下标的速记（语言模型论文天天用）：

- $x_{1:T}=(x_1,\dots,x_T)$；有些代码风格的论文用 $x_{1:T}$ 表示不含 $T$——遇到边界问题看定义。
- $x_{<t}=x_{1:t-1}$，$x_{\le t}=x_{1:t}$；约定 $x_{<1}=\emptyset$（空前缀）。
- $x_{-i}$：除第 $i$ 个以外的全部（Gibbs 采样、博弈论、留一法）。
- $\sum_{i\neq j}$、$\sum_{(x,y)\in\mathcal{D}}$、$\sum_{v\in\mathcal{V}}$：求和下标可以是任意集合。`,
          D(R`⟦L:\mathcal{L}(\theta)⟧ = -⟦norm:\frac{1}{\sum_{i=1}^{N} T_i}⟧ ⟦outer:\sum_{i=1}^{N}⟧ ⟦inner:\sum_{t=1}^{T_i}⟧ \log p_\theta\big(⟦tok:x^{(i)}_t⟧ \mid ⟦pre:x^{(i)}_{<t}⟧\big)`, {
            L: [R`逐 token 平均的负对数似然`, R`标量`, 'L of theta', R`语言模型训练损失的标准写法`],
            norm: [R`按 token 总数归一化`, R`标量`, 'one over the total number of tokens', R`不是 $1/N$，也不是 $1/(NT)$：序列长度各不相同`],
            outer: [R`对序列求和`, R`$i$ 为哑指标`, 'sum over sequences i', R`第 $i$ 条训练序列`],
            inner: [R`对位置求和`, R`范围依赖 $i$`, 'sum over positions t up to T i', R`内层上限 $T_i$ 依赖外层指标——交换次序前必须改写范围`],
            tok: [R`第 $i$ 条序列第 $t$ 个 token`, R`$\in\mathcal{V}$`, 'x super i sub t', R`上标括号 = 样本编号，下标 = 位置`],
            pre: [R`它之前的前缀`, R`长度 $t-1$ 的序列`, 'x super i, before t', R`条件部分；$t=1$ 时为空`],
          }, {
            say: 'L of theta equals minus one over the sum of T i, times the sum over i and over t up to T i, of log p theta of x i t given x i before t.',
            gist: R`两层求和 + 一个归一化常数。读法：**先找哑指标（$i,t$），再看范围是否互相依赖，最后看归一化除以的是什么。**`,
          }),
          DER({
            title: R`从序列似然到双重求和`,
            goal: R`把数据集对数似然 $\log\prod_{i=1}^{N}p_\theta\big(x^{(i)}_{1:T_i}\big)$ 化成上面的双重求和。`,
            steps: [
              [R`\log\prod_{i=1}^{N}p_\theta\big(x^{(i)}_{1:T_i}\big)=\sum_{i=1}^{N}\log p_\theta\big(x^{(i)}_{1:T_i}\big)`, R`log 化积为和（序列之间 i.i.d.，联合概率是乘积）。`],
              [R`p_\theta(x_{1:T})=\prod_{t=1}^{T}p_\theta(x_t\mid x_{<t})`, R`概率链式法则，对任何分布都成立，不需要独立性。`],
              [R`\sum_{i=1}^{N}\log\prod_{t=1}^{T_i}p_\theta\big(x^{(i)}_t\mid x^{(i)}_{<t}\big)=\sum_{i=1}^{N}\sum_{t=1}^{T_i}\log p_\theta\big(x^{(i)}_t\mid x^{(i)}_{<t}\big)`, R`再用一次 log 化积为和。`],
              [R`\mathcal{L}(\theta)=-\frac{1}{\sum_i T_i}\sum_{i=1}^{N}\sum_{t=1}^{T_i}\log p_\theta\big(x^{(i)}_t\mid x^{(i)}_{<t}\big)`, R`取负、除以 token 总数。最大化似然 ⇔ 最小化它（正常数缩放不改变最优解）。`],
            ],
          }),
          NUM({
            k: '计算', q: R`$$\sum_{t=1}^{4}\sum_{s=1}^{t} 1 = \ ?$$`,
            a: 10, tol: 0, e: R`内层给出 $t$，外层 $1+2+3+4=10$。也就是 $1\le s\le t\le 4$ 的数对个数——因果注意力矩阵下三角（含对角）的元素数 $T(T+1)/2$。`,
          }),
          MC({
            k: '找错', q: R`哪一步**错**了？`,
            o: [R`$\prod_{i=1}^{n}2a_i = 2\prod_{i=1}^{n}a_i$`, R`$\sum_{i=1}^{n}2a_i = 2\sum_{i=1}^{n}a_i$`, R`$\log\prod_{i=1}^{n}a_i=\sum_{i=1}^{n}\log a_i\ \ (a_i>0)$`, R`$\sum_{i}\sum_{j}a_ib_j=\big(\sum_i a_i\big)\big(\sum_j b_j\big)$`],
            a: 0, e: R`常数在积里被乘了 $n$ 次：$\prod_i 2a_i = 2^n\prod_i a_i$。取 log 后正好变成 $n\log 2$ 这个加性常数——这就是为什么对数似然里常出现“$+\,\text{const}$”。`,
          }),
          MC({
            k: '指标', q: R`$\sum_{i=1}^{n}\sum_{j=i}^{n}a_{ij}$ 交换求和次序后是？`,
            o: [R`$\sum_{j=1}^{n}\sum_{i=1}^{j}a_{ij}$`, R`$\sum_{j=1}^{n}\sum_{i=j}^{n}a_{ij}$`, R`$\sum_{j=i}^{n}\sum_{i=1}^{n}a_{ij}$`, R`$\sum_{j=1}^{n}\sum_{i=1}^{n}a_{ij}$`],
            a: 0, e: R`范围是 $1\le i\le j\le n$。先固定 $j\in[n]$，再让 $i$ 从 1 到 $j$。把外层的哑指标写进内层的另一顺序（第三项）是无意义的写法。`,
          }),
          NUM({
            k: '计算', q: R`$p_1=\tfrac12,\ p_2=\tfrac14,\ p_3=\tfrac18$。$\log_2\prod_{t=1}^{3}p_t=\ ?$`,
            a: -6, tol: 0, e: R`$\sum_t\log_2 p_t=-1-2-3=-6$。`,
          }),
          MC({
            k: '读式', q: R`Gibbs 采样写作 $x_i\sim p(x_i\mid x_{-i})$。$x_{-i}$ 是？`,
            o: [R`除 $x_i$ 外的所有变量`, R`$x_i$ 的相反数`, R`$x_1,\dots,x_{i-1}$`, R`倒数第 $i$ 个变量`],
            a: 0, e: R`$-i$ 作下标表示“去掉 $i$”。只取前面的变量是 $x_{<i}$。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ 1.4 */
      {
        id: '1.4', title: 'argmax、指示函数与定义符号', en: 'argmax, indicators, definitions', min: 20, t: ['1d'],
        blocks: [
          T`**$\max$ 给值，$\arg\max$ 给位置。** $\max_x f(x)$ 是一个数；$\arg\max_x f(x)$ 是使 $f$ 取最大的 $x$（严格说是一个**集合**，平局时有多个元素，论文通常默认唯一）。

$\arg\max$ 的三条不变性——MLE、softmax、对数域计算都靠它：

1. $g$ 严格递增 ⇒ $\arg\max_x g(f(x))=\arg\max_x f(x)$。所以可以取 $\log$。
2. $c>0$ ⇒ $\arg\max_x c f(x)+b=\arg\max_x f(x)$。所以可以丢掉正的缩放和加性常数。
3. $\arg\min_x f(x)=\arg\max_x\big(-f(x)\big)$。

[[上确界|supremum]] $\sup$ 与 $\max$ 的区别：$\sup$ 总存在（在扩展实数中），但不一定被取到。$\sup_{x\in(0,1)}x=1$，而 $\max_{x\in(0,1)}x$ 不存在。论文为了严谨写 $\sup$，你可以先当 $\max$ 读。`,
          TABLE(['记号', '读作', '含义'], [
            [R`$\mathbb{1}[P]$、$\mathbb{1}_{A}(x)$、$\mathbb{I}\{P\}$`, 'indicator of P', R`$P$ 真为 1，假为 0；$\mathbb{E}\big[\mathbb{1}[A]\big]=\Pr(A)$`],
            [R`$[x]_+=\max(0,x)$`, 'positive part of x', R`即 ReLU；hinge 损失里常见`],
            [R`$\operatorname{sign}(x)$`, 'sign of x', R`$+1,0,-1$（$x=0$ 时的约定因文而异）`],
            [R`$\lfloor x\rfloor,\ \lceil x\rceil$`, 'floor, ceiling', '向下、向上取整'],
            [R`$\operatorname{clip}(x,a,b)$`, 'clip x to a b', R`$\min(\max(x,a),b)$`],
            [R`$:=$、$\triangleq$、$\overset{\text{def}}{=}$`, 'is defined as', '定义：左边是新名字'],
            [R`$=:$`, 'defines', R`反向定义：**右边**是新名字，如 $\sum_i T_i =: M$`],
            [R`$\equiv$`, 'is identically equal to', R`对所有自变量恒等（$f\equiv 0$）；有时也作定义，或模同余`],
          ]),
          NOTE('trap', R`方括号的三种用法：$[x]_+$ 是正部，$[n]$ 是集合 $\{1,\dots,n\}$，$[P]$（Iverson 括号）是指示函数。$\mathbb{E}[\cdot]$ 的方括号只是定界符。`),
          D(R`⟦acc:\mathrm{Acc}⟧ = ⟦avg:\frac{1}{N}\sum_{i=1}^{N}⟧ ⟦ind:\mathbb{1}\Big[⟦pred:\arg\max_{k\in[K]}\ ⟦logit:f_\theta(x_i)_k⟧⟧ = ⟦y:y_i⟧\Big]⟧`, {
            acc: [R`准确率`, R`标量 $\in[0,1]$`, 'accuracy', R`$N$ 个样本上预测正确的比例`],
            avg: [R`样本平均`, R`$i$ 为哑指标`, 'one over N sum over i', R`对 0/1 求平均 = 计数比例`],
            ind: [R`指示函数`, R`$\{0,1\}$`, 'indicator that the prediction equals y i', R`把“是否正确”变成数字`],
            pred: [R`预测类别`, R`$\in[K]$（一个下标，不是概率）`, 'arg max over k of f theta of x i, sub k', R`取得分最高的**类别编号**`],
            logit: [R`模型对第 $k$ 类的得分`, R`标量`, 'f theta of x i, component k', R`$f_\theta(x_i)\in\mathbb{R}^K$，下标 $k$ 取分量`],
            y: [R`真实标签`, R`$\in[K]$`, 'y i', R`数据`],
          }, {
            say: 'Accuracy equals one over N times the sum over i of the indicator that the arg max over k of f theta of x i, k, equals y i.',
            gist: R`准确率对 $\theta$ 几乎处处梯度为 0（指示函数是阶梯），所以训练用交叉熵这类光滑替代（surrogate）损失，评估才用它。`,
          }),
          MC({
            k: '概念', q: R`$f(x)=-(x-3)^2+5$。$\max_x f(x)$ 与 $\arg\max_x f(x)$ 分别是？`,
            o: [R`$5$ 与 $3$`, R`$3$ 与 $5$`, R`$5$ 与 $5$`, R`都是 $3$`],
            a: 0, e: R`最大值是 5，在 $x=3$ 处取到。`,
          }),
          MC({
            k: '概念', q: R`下列哪种变换**不一定**保持 $\arg\max_\theta f(\theta)$ 不变？`,
            o: [R`$f\mapsto f^2$`, R`$f\mapsto \log f$（$f>0$）`, R`$f\mapsto 3f-7$`, R`$f\mapsto e^{f}$`],
            a: 0, e: R`平方在 $f$ 可为负时不是单调的：$f\in\{-5,1\}$ 时平方后最大者变了。其余都是严格递增变换。`,
          }),
          NUM({
            k: '计算', q: R`$$\sum_{i=1}^{5}\,[\,3-i\,]_+=\ ?$$`,
            a: 3, tol: 0, e: R`$2+1+0+0+0=3$。负数被截成 0。`,
          }),
          MC({
            k: '概念', q: R`$\sup_{x>0}e^{-x}$ 是多少？$\max$ 存在吗？`,
            o: [R`$\sup=1$，但 $\max$ 不存在`, R`$\sup=1=\max$`, R`$\sup=0$`, R`$\sup=\infty$`],
            a: 0, e: R`$e^{-x}<1$ 对所有 $x>0$，且 $x\to0^+$ 时趋于 1。上确界 1 不被取到（$x=0$ 不在集合里）。`,
          }),
          MC({
            k: '读式', q: R`论文写 “Let $\sum_{i=1}^{N}T_i =: M$.” 这里定义了什么？`,
            o: [R`$M$（右边是新名字）`, R`$T_i$`, R`$N$`, R`什么也没定义，这是断言`],
            a: 0, e: R`$=:$ 的冒号在哪一侧，哪一侧就是被定义的新符号。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ 1.5 */
      {
        id: '1.5', title: '渐近记号', en: 'Asymptotic notation', min: 20, t: ['1e'],
        blocks: [
          D(R`⟦lhs:f(n)=O\big(g(n)\big)⟧\ \ ⟦iff:\iff⟧\ \ ⟦C:\exists\,C>0,\ n_0⟧\ \ ⟦all:\forall n\ge n_0⟧:\ \ ⟦bd:|f(n)|\le C\,g(n)⟧`, {
            lhs: [R`大 O`, R`关于 $f,g$ 的命题`, 'f of n is big O of g of n', R`$f$ 的增长**至多**与 $g$ 同阶`],
            iff: [R`定义`, '—', 'if and only if', R`这一行是大 O 的定义`],
            C: [R`存在常数与起点`, R`$C$ 不依赖 $n$`, 'there exist a constant C and n zero', R`常数被“藏起来”——$O$ 不关心 $100n$ 还是 $n$`],
            all: [R`足够大的 $n$`, R`全称量词`, 'for all n at least n zero', R`只看尾部行为，小 $n$ 不算数`],
            bd: [R`上界`, R`不等式`, 'absolute f of n is at most C g of n', R`只给上界，所以 $n=O(n^2)$ 也对（虽然不紧）`],
          }, {
            say: 'f of n is big O of g of n if and only if there exist C greater than zero and n zero such that for all n at least n zero, the absolute value of f of n is at most C times g of n.',
            gist: R`“$=$” 在这里是单向的，实为 $f\in O(g)$。不能写 $O(g)=f$，也不能从 $f=O(h),\,g=O(h)$ 推出 $f=g$。`,
          }),
          TABLE(['记号', '读作', '含义（$n\\to\\infty$）'], [
            [R`$f=O(g)$`, 'big O of g', R`$f\lesssim g$：至多同阶（上界）`],
            [R`$f=\Omega(g)$`, 'big Omega of g', R`至少同阶（下界）`],
            [R`$f=\Theta(g)$`, 'big Theta of g', R`同阶：既 $O$ 又 $\Omega$；也写 $f\asymp g$`],
            [R`$f=o(g)$`, 'little o of g', R`$f/g\to0$：严格更低阶。$o(1)$ = 趋于 0 的量`],
            [R`$f=\tilde O(g)$`, 'O tilde of g', R`忽略对数因子的 $O$，如 $n\log^2 n=\tilde O(n)$`],
            [R`$f\lesssim g$`, 'f is at most g up to constants', R`$f\le Cg$；理论论文偏爱这个写法`],
          ]),
          NOTE('trap', R`**先问：哪个变量趋于哪里？** 复杂度里是 $n\to\infty$；泰勒展开 $f(x+\delta)=f(x)+\nabla f(x)^\top\delta+O(\|\delta\|^2)$ 里是 $\delta\to0$。$O(\|\delta\|^2)$ 在 $\delta\to0$ 时是“小”，在 $n\to\infty$ 的语境里 $O(n^2)$ 是“大”。`),
          T`$\sim$ 的三种含义，靠上下文区分：

- $z\sim\mathcal{N}(0,I)$：**服从**某分布（distributed as）。左边是随机变量，右边是分布。
- $f(n)\sim g(n)$：**渐近等价**，$f/g\to1$。如 $H_n=\sum_{k\le n}1/k\sim\ln n$。
- 应用论文里的 “loss $\sim N^{-0.07}$”：**大致按……缩放**（scales like），比 $\propto$ 更松。

$\approx$ 是数值近似，不带精确定义；$\propto$ 是精确的正比（见 0.1）。`,
          MC({
            k: '概念', q: R`$f(n)=3n^2+100\,n\log n$。最准确的描述？`,
            o: [R`$\Theta(n^2)$`, R`$\Theta(n\log n)$`, R`$O(n)$`, R`$\Theta(n^3)$`],
            a: 0, e: R`$n\log n=o(n^2)$，所以第二项最终被第一项支配。$O(n^3)$ 也成立但不紧；$\Theta$ 要求同阶。`,
          }),
          MS({
            k: '判断', q: R`选出所有**成立**的（$n\to\infty$）：`,
            o: [R`$n=O(n^2)$`, R`$\log n=o(n)$`, R`$2^{n+1}=O(2^n)$`, R`$n\log n=\Theta(n)$`, R`$n^2=o(n^2)$`],
            a: [0, 1, 2], e: R`$2^{n+1}=2\cdot2^n$，常数因子被 $O$ 吸收。$n\log n/n=\log n\to\infty$，不是 $\Theta(n)$。任何 $f\neq0$ 都不是 $o(f)$。`,
          }),
          NUM({
            k: '计算', q: R`单头注意力计算 $QK^\top$ 的代价是 $\Theta(n^2d)$。序列长度 $n$ 翻倍、$d$ 不变，计算量约变为原来的几倍？`,
            a: 4, tol: 0, e: R`$(2n)^2d=4n^2d$。这就是长上下文的平方瓶颈。`,
          }),
          MC({
            k: '翻译', q: R`一篇论文写 “$\hat\theta_n-\theta^\star=O_p(n^{-1/2})$”，并在别处写 “$x\sim p_{\text{data}}$”。两处的读法分别是？`,
            o: [R`估计误差以 $1/\sqrt n$ 的速度收缩（依概率有界的阶）；$x$ 服从数据分布`, R`两处都表示渐近等价`, R`误差恰好等于 $1/\sqrt n$；$x$ 约等于数据分布`, R`误差至少 $1/\sqrt n$；$x$ 正比于 $p$`],
            a: 0, e: R`$O_p$ 是概率版的大 O：$\sqrt n(\hat\theta_n-\theta^\star)$ 依概率有界。它是上界，不是等式，也不是下界。$\sim$ 右边是分布时读 “is distributed as”。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ 1.6 */
      {
        id: '1.6', title: '读定理：假设、量词、概率', en: 'Reading a theorem statement', min: 25, t: ['1f', '1b'],
        blocks: [
          T`论文的形式化段落有固定角色：**Definition** 引入名字；**Assumption** 列条件；**Lemma** 是中间工具；**Theorem/Proposition** 是主结论；**Corollary** 是推论；**Proof sketch** 只给关键步骤。读一个定理按顺序问：

1. **假设**：凸？光滑？有界？i.i.d.？——结论只在假设下成立。
2. **量词**：对所有 $h$ 一致成立，还是对某个固定的 $h$？
3. **概率**：断言以多大概率成立？对什么随机性？
4. **常数**：哪些量被藏进 $C$、$O(\cdot)$、“up to constants”？
5. **形状**：界怎样随 $n$、$\delta$、维数变化？——这通常是作者真正想说的。`,
          D(R`⟦pr:\Pr_{⟦S:S\sim\mathcal{D}^{n}⟧}⟧\Big[\,⟦all:\forall h\in\mathcal{H}⟧:\ ⟦R:R(h)⟧\le ⟦Rh:\hat R_S(h)⟧+⟦cx:\sqrt{\frac{\log|\mathcal{H}|+\log(1/\delta)}{2n}}⟧\,\Big]\ ⟦conf:\ge 1-\delta⟧`, {
            pr: [R`对样本的概率`, R`$[0,1]$`, 'the probability over S', R`随机性**只**来自训练集的抽取`],
            S: [R`训练集，$n$ 个 i.i.d. 样本`, R`$\mathcal{D}^n$ 是 $n$ 重积分布`, 'S drawn from D to the n', R`上标 $n$ 表示独立抽 $n$ 次`],
            all: [R`一致成立`, R`量词在概率**内部**`, 'for all h in script H', R`同一个好事件里所有假设同时满足——所以可以用于数据选出的 $\hat h$`],
            R: [R`真实风险`, R`标量`, 'the true risk of h', R`$\mathbb{E}_{(x,y)\sim\mathcal{D}}[\ell(h(x),y)]$，未知`],
            Rh: [R`经验风险（训练误差）`, R`标量，随 $S$ 变化`, 'the empirical risk of h on S', R`$\frac1n\sum_{i}\ell(h(x_i),y_i)$`],
            cx: [R`泛化间隙的界`, R`标量`, 'square root of log size of H plus log one over delta, over two n', R`随 $n$ 以 $1/\sqrt n$ 收缩；对置信度只是 $\log(1/\delta)$ 依赖`],
            conf: [R`置信水平`, R`$\delta\in(0,1)$ 是失败概率`, 'is at least one minus delta', R`“with probability at least $1-\delta$”`],
          }, {
            say: 'With probability at least one minus delta over the draw of S from D to the n, for all h in H, the true risk of h is at most the empirical risk plus the square root of log size of H plus log one over delta, over two n.',
            gist: R`有限假设类的泛化界。假设：损失取值于 $[0,1]$、样本 i.i.d.。读法：“训练误差 + 复杂度项 ≥ 真实误差”，且以高概率对所有假设同时成立。`,
          }),
          DER({
            title: R`证明梗概：Hoeffding + 并集界`,
            goal: R`论文的 proof sketch 往往只有三行。逐行补全它在用什么。`,
            steps: [
              [R`\Pr_S\big[R(h)-\hat R_S(h)>\epsilon\big]\le e^{-2n\epsilon^2}\qquad\text{(fixed } h\text{)}`, R`Hoeffding 不等式：$\hat R_S(h)$ 是 $n$ 个 $[0,1]$ 中 i.i.d. 变量的均值。注意 $h$ **必须事先固定**，不能依赖 $S$。`],
              [R`\Pr_S\big[\exists h\in\mathcal{H}: R(h)-\hat R_S(h)>\epsilon\big]\le|\mathcal{H}|\,e^{-2n\epsilon^2}`, R`并集界（union bound）：$\Pr(\bigcup_h A_h)\le\sum_h\Pr(A_h)$。$\exists$ 对应并集——这一步把“固定 $h$”升级为“一致”。`],
              [R`|\mathcal{H}|\,e^{-2n\epsilon^2}=\delta\ \Longrightarrow\ \epsilon=\sqrt{\frac{\log|\mathcal{H}|+\log(1/\delta)}{2n}}`, R`令右边等于失败概率 $\delta$，解出 $\epsilon$。`],
              [R`\Pr_S\big[\forall h:\ R(h)\le\hat R_S(h)+\epsilon\big]\ge1-\delta`, R`取补事件：$\neg\exists=\forall\neg$，概率 $\ge 1-\delta$。`],
            ],
            end: R`三个动作——**集中不等式、并集界、解出 $\epsilon$**——是大量理论论文的骨架。看到 $\log|\mathcal{H}|$ 或 $\log(1/\delta)$，就知道用了并集界与指数尾界。`,
          }),
          TABLE(['论文用语', '精确含义'], [
            ['with probability at least $1-\\delta$', R`存在一个概率 $\ge1-\delta$ 的事件，在其上结论成立`],
            ['with high probability (w.h.p.)', R`失败概率随 $n$ 趋于 0（如以概率 $1-1/n$ 成立），或指上面的 $1-\delta$`],
            ['almost surely (a.s.)', R`以概率 1 成立；可能有概率为 0 的例外`],
            ['for sufficiently large $n$', R`$\exists n_0\ \forall n\ge n_0$`],
            ['up to constants / absolute constant', R`忽略不依赖问题参数的常数因子`],
            ['up to an additive constant', R`差一个与所关心变量无关的加性常数`],
            ['uniformly over $h\\in\\mathcal{H}$', R`$\forall h$ 在概率内部（同时成立）`],
            ['tight / vacuous', R`界不能再改进 / 界大于平凡值（如风险界 $>1$），无信息`],
          ]),
          T`**充分与必要**：定理 “若 $A$ 则 $B$” 说 $A$ 是 $B$ 的[[充分条件|sufficient condition]]。它**不**说 $A$ 不成立时 $B$ 不成立——那需要 $B\Rightarrow A$（[[必要条件|necessary condition]]）。“$B$ only if $A$” 就是 $B\Rightarrow A$。`,
          NUM({
            k: '计算', q: R`上面的界中取 $\log|\mathcal{H}|=10$，$\log(1/\delta)=2$，$n=600$。复杂度项 $\sqrt{\cdot}$ 等于多少？`,
            a: 0.1, tol: 0.001, e: R`$\sqrt{12/1200}=\sqrt{0.01}=0.1$。`,
          }),
          NUM({
            k: '计算', q: R`其他不变，$n$ 从 1000 增加到 4000，复杂度项变为原来的几倍？`,
            a: 0.5, tol: 0.001, e: R`$\propto 1/\sqrt n$：$\sqrt{1000/4000}=1/2$。要把间隙减半，需要 4 倍数据。`,
          }),
          MC({
            k: '读式', q: R`在 $\Pr_{S}[\forall h\in\mathcal{H}: \cdots]\ge1-\delta$ 中，什么是随机的？`,
            o: [R`训练集 $S$`, R`假设 $h$`, R`$\delta$`, R`真实风险 $R(h)$`],
            a: 0, e: R`概率的下标是 $S$。$h$ 被全称量词约束，$R(h)$ 对固定 $h$ 是确定的数，$\delta$ 是用户选的。`,
          }),
          MC({
            k: '逻辑', q: R`定理：“若 $f$ 凸且 $L$-光滑、步长 $\eta\le1/L$，则梯度下降收敛到最优值。”能推出什么？`,
            o: [R`对非凸 $f$，定理不给结论——梯度下降可能收敛，也可能不收敛`, R`对非凸 $f$，梯度下降一定不收敛`, R`步长 $>1/L$ 时一定发散`, R`收敛则 $f$ 必然是凸的`],
            a: 0, e: R`定理只给出充分条件。否定前件（$\neg A$）推不出任何关于 $B$ 的结论；由 $B$ 反推 $A$ 也不行。`,
          }),
          MC({
            k: '翻译', q: R`“$\hat\theta_n\to\theta^\star$ almost surely” 与 “with probability $1-\delta$” 的区别？`,
            o: [R`前者是概率 1 的极限陈述；后者是有限样本下允许 $\delta$ 失败概率`, R`两者相同`, R`前者允许 $\delta$ 失败`, R`后者是确定性陈述`],
            a: 0, e: R`a.s. = 例外事件的概率为 0，常用于渐近结论；$1-\delta$ 型结论适用于给定的有限 $n$，代价是失败概率与 $\log(1/\delta)$ 项。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ 1.7 */
      {
        id: '1.7', title: '论文句式：定义、断言与不失一般性', en: 'Paper phrasing, definitions vs. claims, w.l.o.g.', min: 15, t: ['1b', '1f', '1d'],
        blocks: [
          T`先分清一句话的**角色**——它决定你要不要停下来验证：

- **定义**（不需要验证，只需记住）：Let … / Denote … / We write … / … $:=$ … / where … is …
- **假设**（记下来，后面每个结论都依赖它）：Assume / Suppose / We consider the setting where …
- **断言**（需要理由）：We show / It follows that / Hence / Thus / Note that / One can verify that。“Clearly / It is easy to see” 表示作者省略了步骤，不代表它真的显然。`,
          TABLE(['论文写法', '读法要点'], [
            [R`where $\sigma(\cdot)$ denotes the sigmoid`, R`公式后的 where 子句是**定义**，先回头补齐类型`],
            [R`we drop the subscript $\theta$ when clear`, R`后面 $p$ 其实是 $p_\theta$`],
            [R`with a slight abuse of notation`, R`同一个符号被借用为另一含义，如用 $p(x)$、$p(z)$ 表示两个不同密度`],
            [R`$\log p(x\mid z)= -\tfrac{1}{2\sigma^2}\|x-\mu(z)\|^2+\text{const}$`, R`const 只相对于**当前关心的变量**（此处 $\mu$/网络参数）是常数`],
            [R`the expectation is taken over …`, R`补全 $\mathbb{E}$ 省略的下标`],
            [R`w.l.o.g., assume $\|x\|_2=1$`, R`作者声称：问题对缩放不变，归一化不丢失任何情形`],
          ]),
          NOTE('trap', R`$p(x)$ 和 $p(z)$ 通常是**两个不同的函数**，靠自变量名区分（规范写法是 $p_X(x)$、$p_Z(z)$）。所以 $p(x)$ 里的 $x$ 不能随便改名成 $z$——这和哑变量的规则相反。`),
          T`**w.l.o.g. 的检验**：作者把一般情形归约到特例时，必须存在一个变换，把任意情形映到特例且不改变要证的结论。常见三类：

1. **缩放不变**：结论只依赖方向（余弦相似度）⇒ 可设单位范数。
2. **对称/置换不变**：结论不依赖编号 ⇒ 可设 $x_1\ge x_2\ge\cdots$。
3. **平移不变**：结论只依赖差值（softmax 对 logits 整体平移不变）⇒ 可设均值为 0 或 $\max_k z_k=0$。

如果这个变换会改变结论，“w.l.o.g.” 就是错的——审稿人最爱抓的漏洞之一。`,
          MC({
            k: '判断', q: R`检索时按 $s(q,k)=q^\top k$ 给候选 key 排序。下列哪个 “w.l.o.g.” 是**合法**的？`,
            o: [R`w.l.o.g. 设 $\|q\|_2=1$`, R`w.l.o.g. 设所有 $\|k\|_2=1$`, R`w.l.o.g. 设 $q^\top k\ge0$`, R`w.l.o.g. 设 $q=k$`],
            a: 0, e: R`把 $q$ 乘以正数 $c$，所有分数同乘 $c$，排序不变。但把每个 $k$ 归一化会改变点积排序（长 key 被惩罚）——这正是点积检索与余弦检索的区别。`,
          }),
          MC({
            k: '角色', q: R`“Let $h_t\in\mathbb{R}^d$ denote the hidden state at step $t$.” 这句话是？`,
            o: [R`定义：引入符号与类型`, R`断言：需要证明`, R`假设：限制了问题`, R`引理`],
            a: 0, e: R`Let/denote 是定义句式，顺带给出了类型 $\mathbb{R}^d$。读到时只需在脑中“声明变量”。`,
          }),
          MC({
            k: '读式', q: R`$$\log p_\theta(x\mid z)=-\frac{1}{2\sigma^2}\big\|x-\mu_\theta(z)\big\|^2+\text{const}$$ 这里的 const 与什么无关？`,
            o: [R`与 $\theta$ 无关（$\sigma$ 固定时），因此对 $\theta$ 优化时可丢弃`, R`与一切无关，是普适常数`, R`与 $x$ 有关、与 $z$ 无关`, R`与 $\sigma$ 无关`],
            a: 0, e: R`完整式子里 const $=-\tfrac{d}{2}\log(2\pi\sigma^2)$，依赖 $\sigma$ 和维数 $d$，不依赖 $\theta$。若 $\sigma$ 也要学习，就不能丢。`,
          }),
          MC({
            k: '角色', q: R`哪个句子是**需要理由的断言**？`,
            o: [R`It follows that the gradient is bounded by $G$.`, R`Let $\mathcal{V}$ denote the vocabulary.`, R`We write $x_{<t}$ for $(x_1,\dots,x_{t-1})$.`, R`Assume the losses lie in $[0,1]$.`],
            a: 0, e: R`It follows that / hence / thus 引出推论，应能从前文推出。其余分别是定义、记号约定和假设。`,
          }),
        ],
      },
    ],
    checkpoint: [
      MC({ t: ['1a'], k: '读式', q: R`$\mathcal{S}=\{\,i\in[N] : y_i\neq \hat y_i\,\}$。$|\mathcal{S}|/N$ 是什么？`, o: [R`错误率`, R`准确率`, R`被预测为正类的比例`, R`样本数`], a: 0, e: R`$\mathcal{S}$ 是预测错误的样本下标集合，$|\cdot|$ 计数，除以 $N$ 得错误率 $=1-\mathrm{Acc}$。` }),
      MC({ t: ['1a'], k: '类型', q: R`$\phi:\mathcal{V}\to\mathbb{R}^{d}$，$\mathcal{V}$ 是词表。$\phi$ 最可能是？`, o: [R`嵌入查表：每个 token 映到一个 $d$ 维向量`, R`把向量映回 token 的解码器`, R`$d$ 个词组成的集合`, R`一个 $d\times d$ 矩阵`], a: 0, e: R`定义域是 token 集合，陪域是 $\mathbb{R}^d$：embedding。` }),
      MC({ t: ['1a'], k: '读式', q: R`$(\mathrm{LN}\circ\mathrm{Attn})(x)$ 等于？`, o: [R`$\mathrm{LN}(\mathrm{Attn}(x))$`, R`$\mathrm{Attn}(\mathrm{LN}(x))$`, R`$\mathrm{LN}(x)\cdot\mathrm{Attn}(x)$`, R`$\mathrm{LN}(x)+\mathrm{Attn}(x)$`], a: 0, e: R`复合从右往左：先 Attn 后 LN（这是 Post-LN 去掉残差的写法）。` }),
      MC({ t: ['1b'], k: '翻译', q: R`“对任意 $\epsilon>0$，都存在网络 $g$ 使得 $\sup_{x\in K}|f(x)-g(x)|<\epsilon$。”这里 $g$ 可以依赖 $\epsilon$ 吗？`, o: [R`可以：$g$ 在 $\epsilon$ 之后被选`, R`不可以：$g$ 必须对所有 $\epsilon$ 相同`, R`只在 $\epsilon<1$ 时可以`, R`题目无法判断`], a: 0, e: R`$\forall\epsilon\ \exists g$：每个精度可以用不同（通常更大）的网络。若是 $\exists g\ \forall\epsilon$，就要求 $g=f$ 精确相等。` }),
      MC({ t: ['1b'], k: '逻辑', q: R`“$\exists\,i\in[N]: \ell_i>\tau$” 的否定？`, o: [R`$\forall i\in[N]: \ell_i\le\tau$`, R`$\exists i: \ell_i\le\tau$`, R`$\forall i: \ell_i<\tau$`, R`$\exists i: \ell_i<\tau$`], a: 0, e: R`$\neg\exists=\forall\neg$，$\neg(>)$ 是 $\le$（不是 $<$）。` }),
      NUM({ t: ['1c'], k: '计算', q: R`$$\sum_{i=1}^{3}\sum_{j=1}^{2}(i\cdot j)=\ ?$$`, a: 18, tol: 0, e: R`可分离：$\big(\sum_i i\big)\big(\sum_j j\big)=6\cdot3=18$。` }),
      MC({ t: ['1c'], k: '找错', q: R`推导中哪一步**错**？`, o: [R`$\log\prod_{t=1}^{T}c\,p_t=\log c+\sum_{t=1}^{T}\log p_t$`, R`$\log\prod_{t=1}^{T}p_t=\sum_{t=1}^{T}\log p_t$`, R`$\sum_{t=1}^{T}c\,a_t=c\sum_{t=1}^{T}a_t$`, R`$\sum_{t=1}^{T}\sum_{s<t}a_{ts}=\sum_{s=1}^{T-1}\sum_{t=s+1}^{T}a_{ts}$`], a: 0, e: R`$\prod_t c\,p_t=c^T\prod_t p_t$，取 log 后是 $T\log c$。三角范围交换：$1\le s<t\le T$，正确。` }),
      MC({ t: ['1c'], k: '读式', q: R`$p(x_{1:T})=\prod_{t=1}^{T}p(x_t\mid x_{<t})$ 中 $t=1$ 的那一项是？`, o: [R`$p(x_1)$（条件为空前缀）`, R`$p(x_1\mid x_0)$，需要额外的 $x_0$`, R`1`, R`$p(x_T)$`], a: 0, e: R`$x_{<1}$ 是空序列，条件为空即边际 $p(x_1)$。实践中常用一个 BOS token 充当这个空前缀。` }),
      MC({ t: ['1d'], k: '概念', q: R`为什么 $\arg\max_\theta\prod_i p_\theta(x_i)=\arg\min_\theta\big(-\frac1N\sum_i\log p_\theta(x_i)\big)$？`, o: [R`$\log$ 严格递增；乘以 $-\frac1N$ 把 max 变 min 且不改变位置`, R`因为 $\log$ 是凸函数`, R`因为样本是 i.i.d.`, R`只在 $N\to\infty$ 时成立`], a: 0, e: R`三条不变性：严格递增变换、正缩放、取负换 max/min。与凸性和样本量无关（i.i.d. 只用于写出乘积形式）。` }),
      NUM({ t: ['1d'], k: '计算', q: R`3 个样本的 logits 与标签：$f(x_1)=(2,1,0),\,y_1=1$；$f(x_2)=(0,3,1),\,y_2=3$；$f(x_3)=(1,0,5),\,y_3=3$（类别从 1 编号）。$\frac{1}{3}\sum_i\mathbb{1}[\arg\max_k f(x_i)_k=y_i]=\ ?$`, a: 2 / 3, tol: 0.01, e: R`argmax 分别为 1、2、3；第 2 个样本标签是 3，预测错。准确率 $2/3$。` }),
      MC({ t: ['1d'], k: '记号', q: R`$f\equiv 0$ 与 $f(x)=0$ 的区别？`, o: [R`前者：$f$ 在所有点都为 0；后者：可以只是关于某个 $x$ 的方程`, R`完全相同`, R`前者是定义，后者是近似`, R`前者是模 0 同余`], a: 0, e: R`$\equiv$ 强调“恒等于”（作为函数相等）；$f(x)=0$ 可能是要解的方程。` }),
      MC({ t: ['1e'], k: '概念', q: R`$f(x+\delta)=f(x)+\nabla f(x)^\top\delta+o(\|\delta\|)$ 中 $o(\|\delta\|)$ 的意思？`, o: [R`$\delta\to0$ 时，余项比 $\|\delta\|$ 更快趋于 0`, R`余项等于 0`, R`余项至多是 $\|\delta\|$ 的常数倍，$\delta\to\infty$`, R`余项与 $\|\delta\|$ 同阶`], a: 0, e: R`小 o：余项 $/\|\delta\|\to0$（当 $\delta\to0$）。这正是可微的定义。` }),
      MC({ t: ['1e'], k: '翻译', q: R`“training time is $\tilde O(nd)$” 意味着？`, o: [R`至多 $nd$ 乘上常数与对数因子`, R`恰好 $nd$`, R`至少 $nd$`, R`$nd$ 的期望`], a: 0, e: R`$\tilde O$ 隐藏 polylog 因子，如 $nd\log n$ 也算。它是上界。` }),
      MC({ t: ['1f'], k: '读式', q: R`“Under Assumption 1, w.p. at least $1-\delta$, $\|\hat\theta-\theta^\star\|\le C\sqrt{d\log(1/\delta)/n}$ for an absolute constant $C$.” 要把误差界减半，数据量 $n$ 需要？`, o: [R`变为 4 倍`, R`变为 2 倍`, R`变为 $\sqrt2$ 倍`, R`与 $n$ 无关`], a: 0, e: R`界 $\propto 1/\sqrt n$；$\sqrt{n/4n}=1/2$。` }),
      MC({ t: ['1f'], k: '逻辑', q: R`引理：“If the loss is convex, every local minimum is global.” 某个损失的每个局部极小都是全局的。可以推出它是凸的吗？`, o: [R`不能：凸是充分条件，不是必要条件`, R`能：这是 iff`, R`能：逆否命题`, R`不能，因为引理是错的`], a: 0, e: R`$A\Rightarrow B$ 不能推 $B\Rightarrow A$。逆否命题是 $\neg B\Rightarrow\neg A$。存在非凸但所有局部极小都全局的函数（如某些矩阵分解目标）。` }),
      MC({ t: ['1f', '1b'], k: '判断', q: R`下面哪个 “w.l.o.g.” 是**错**的？`, o: [R`研究 $\|Ax\|$ 的最大值时，w.l.o.g. 设 $x=e_1$`, R`研究 softmax 输出时，w.l.o.g. 设 $\max_k z_k=0$`, R`研究 $\cos(u,v)$ 时，w.l.o.g. 设 $\|u\|=\|v\|=1$`, R`研究集合 $\{a_1,\dots,a_n\}$ 的最大元时，w.l.o.g. 设 $a_1\ge\cdots\ge a_n$`], a: 0, e: R`$\|Ax\|$ 依赖 $x$ 的方向，不能把所有方向都换成 $e_1$（除非 $A$ 有特殊对称性）。softmax 平移不变、余弦缩放不变、集合的最大元与编号无关——其余三项合法。` }),
    ],
  });
})();
