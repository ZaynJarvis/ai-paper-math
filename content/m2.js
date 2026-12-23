(function () {
  const { R, T, H, EQ, D, W, NOTE, TABLE, MC, MS, NUM, DER } = Course.h;

  Course.module({
    id: 'm2', n: 2, title: '线性代数', short: '线性代数', en: 'Linear algebra for ML', hours: '5.5 h',
    targets: [
      { id: '2a', text: '任意矩阵/向量表达式（转置、批维、广播）立即说出形状；分清行向量与列向量约定' },
      { id: '2b', text: '内积、范数（$\\ell_1,\\ell_2,\\ell_\\infty$、Frobenius、谱范数）与余弦相似度；单位化后点积 = 余弦，$\\|x-y\\|^2$ 与余弦的关系' },
      { id: '2c', text: '矩阵即线性映射：列空间、秩、行列式、逆、正交矩阵、正交投影 $P=X(X^\\top X)^{-1}X^\\top$' },
      { id: '2d', text: '特征分解、对称矩阵谱定理、半正定（$x^\\top Ax\\ge 0$）、二次型；协方差矩阵是半正定的' },
      { id: '2e', text: 'SVD 与低秩近似（Eckart–Young）：截断误差 = 被丢弃奇异值的平方和；与 LoRA / 压缩的联系' },
      { id: '2f', text: '迹技巧（$\\operatorname{tr}(AB)=\\operatorname{tr}(BA)$、$\\|A\\|_F^2=\\operatorname{tr}(A^\\top A)$）、Hadamard $\\odot$、外积、Kronecker $\\otimes$、$\\operatorname{vec}$、$\\operatorname{diag}$、块矩阵' },
      { id: '2g', text: '张量与 einsum / 指标记法：批量矩阵乘、多头注意力的指标写法' },
    ],
    units: [
      /* ---------------- 2.1 ---------------- */
      {
        id: '2.1', title: '形状、转置、批维与广播', en: 'Shapes, transposes, batch dims, broadcasting', min: 20, t: ['2a'],
        blocks: [
          T`三条规则覆盖论文里 90% 的形状推断：

1. **乘法**：$(a\times b)(b\times c)=a\times c$。转置翻转乘积顺序：$(AB)^\top=B^\top A^\top$，$(AB)^{-1}=B^{-1}A^{-1}$。
2. **数据矩阵按行堆样本**：$X\in\mathbb{R}^{n\times d}$，第 $i$ 行 $x_i^\top$ 是第 $i$ 个样本。于是 $X^\top X\in\mathbb{R}^{d\times d}$（特征×特征），$XX^\top\in\mathbb{R}^{n\times n}$（样本两两内积，[[Gram 矩阵|Gram matrix]]）。
3. **批维在前、矩阵维在后**：$Q\in\mathbb{R}^{B\times h\times n\times d_k}$ 上的 $QK^\top$ 只转置、只相乘**最后两维**，前面的维度逐个配对（批量矩阵乘）。`,
          D(R`⟦Y:Y⟧ = ⟦X:X⟧\,⟦W:W⟧ + ⟦b:\mathbf{1}_n b^\top⟧`, {
            Y: [R`输出`, R`$\mathbb{R}^{n\times k}$`, 'Y', R`每行是一个样本的 $k$ 维输出`],
            X: [R`输入数据矩阵`, R`$\mathbb{R}^{n\times d}$`, 'X', R`行 = 样本（行约定）`],
            W: [R`权重`, R`$\mathbb{R}^{d\times k}$`, 'W', R`行约定下写在右边；列约定写成 $Wx$，$W\in\mathbb{R}^{k\times d}$`],
            b: [R`偏置广播到每一行`, R`$(n\times 1)(1\times k)=n\times k$`, 'one n times b transpose', R`$\mathbf{1}_n$ 是全 1 列向量。论文通常直接写 $XW+b$，这一项就是那个隐式广播的显式写法`],
          }, { say: 'Y equals X W plus one-n b transpose.', gist: R`线性层的批量形式。论文写 $XW+b$ 时，加号两边形状不同（$n\times k$ 与 $k$），这里的 $+$ 就是**广播**。` }),
          NOTE('eng', R`广播（broadcasting）规则：从**最右**一维开始对齐，每对维度要么相等，要么其中之一为 1（或缺失）。$(B,n,d)+(d)$ 合法；$(B,n,d)+(n)$ 不合法（$n$ 会去和 $d$ 对齐），要写成 $(n,1)$。数学论文不写广播规则，读到形状不匹配的 $+$ 或 $\odot$ 时自己补上。`),
          MC({
            k: '形状', q: R`$X\in\mathbb{R}^{n\times d}$（行为样本）。$\mu=\frac{1}{n}X^\top\mathbf{1}_n$ 是什么？`,
            o: [R`$\mathbb{R}^{d}$ 列向量：各特征的均值`, R`$\mathbb{R}^{n}$：各样本的均值`, R`标量：全体元素均值`, R`$n\times d$ 矩阵`],
            a: 0, e: R`$(d\times n)(n\times 1)=d\times 1$。$X^\top\mathbf{1}_n$ 把所有行（样本）加起来，得到每个特征的和；除以 $n$ 即特征均值。`,
          }),
          MC({
            k: '形状', q: R`$A\in\mathbb{R}^{m\times n}$，$B\in\mathbb{R}^{n\times p}$。$(AB)^\top$ 等于？`,
            o: [R`$B^\top A^\top$`, R`$A^\top B^\top$`, R`$BA$`, R`$(BA)^\top$`],
            a: 0, e: R`转置翻转顺序：$(AB)^\top=B^\top A^\top$，形状 $(p\times n)(n\times m)=p\times m$。$A^\top B^\top$ 形状 $(n\times m)(p\times n)$ 一般不能相乘。`,
          }),
          MC({
            k: '广播', q: R`张量 $H$ 形状为 $(B,n,d)$，且 $n\ne d$。按 NumPy/PyTorch 广播规则，下面哪个加法**不合法**？`,
            o: [R`$H + v$，$v$ 形状 $(d)$`, R`$H + v$，$v$ 形状 $(n)$`, R`$H + v$，$v$ 形状 $(1,n,1)$`, R`$H + v$，$v$ 形状 $(B,1,d)$`],
            a: 1, e: R`从最右维对齐：$(n)$ 会和 $d$ 对齐，$n\ne d$ 且都不为 1 ⇒ 报错。要对每个位置加偏置需写成 $(n,1)$ 或 $(1,n,1)$。`,
          }),
          MC({
            k: '读式', q: R`$X\in\mathbb{R}^{n\times d}$ 的行是 $n$ 个 embedding。哪个矩阵的 $(i,j)$ 元是第 $i$ 与第 $j$ 个 embedding 的内积？`,
            o: [R`$XX^\top\in\mathbb{R}^{n\times n}$`, R`$X^\top X\in\mathbb{R}^{d\times d}$`, R`$X\odot X$`, R`$\mathbf{1}^\top X$`],
            a: 0, e: R`$(XX^\top)_{ij}=\sum_c X_{ic}X_{jc}=x_i^\top x_j$。这就是检索里 query–key 打分矩阵的形状来源。$X^\top X$ 是特征之间的二阶矩（中心化后除以 $n$ 即协方差）。`,
          }),
        ],
      },
      /* ---------------- 2.2 ---------------- */
      {
        id: '2.2', title: '内积、范数与余弦相似度', en: 'Inner products, norms, cosine similarity', min: 25, t: ['2b'],
        blocks: [
          T`[[内积|inner product]] $\langle x,y\rangle=x^\top y=\sum_i x_iy_i$。[[范数|norm]] 衡量大小；论文里 $\|\cdot\|$ 不带下标时，向量默认 $\ell_2$，**矩阵则要看上下文**（谱范数还是 Frobenius）。`,
          TABLE(['记号', '定义', '读作', '常见用途'], [
            [R`$\|x\|_1$`, R`$\sum_i |x_i|$`, 'L1 norm of x', 'L1 正则（稀疏）、TV 距离'],
            [R`$\|x\|_2$`, R`$\sqrt{\sum_i x_i^2}=\sqrt{x^\top x}$`, 'L2 norm / Euclidean norm', '距离、权重衰减、归一化'],
            [R`$\|x\|_\infty$`, R`$\max_i |x_i|$`, 'infinity norm / max norm', '对抗扰动预算、量化误差'],
            [R`$\|x\|_p$`, R`$(\sum_i|x_i|^p)^{1/p}$`, 'L p norm', '统称'],
            [R`$\|A\|_F$`, R`$\sqrt{\sum_{ij}A_{ij}^2}$`, 'Frobenius norm', '矩阵误差、权重衰减'],
            [R`$\|A\|_2$`, R`$\max_{\|x\|_2=1}\|Ax\|_2=\sigma_{\max}(A)$`, 'spectral norm / operator norm', 'Lipschitz 常数、谱归一化'],
          ]),
          T`常用不等式：$\|x\|_\infty\le\|x\|_2\le\|x\|_1\le\sqrt{d}\,\|x\|_2$；$\|A\|_2\le\|A\|_F$；[[柯西–施瓦茨不等式|Cauchy–Schwarz inequality]] $|x^\top y|\le\|x\|_2\|y\|_2$。最后一条保证了下面的余弦在 $[-1,1]$ 内。`,
          D(R`⟦cos:\cos(x,y)⟧ = \frac{⟦dot:x^\top y⟧}{⟦nx:\|x\|_2⟧\,⟦ny:\|y\|_2⟧}`, {
            cos: [R`余弦相似度（cosine similarity）`, R`标量 $\in[-1,1]$`, 'cosine of x and y', R`只看方向不看长度：两向量夹角的余弦`],
            dot: [R`点积`, R`标量`, 'x transpose y', R`方向一致性 × 两者长度`],
            nx: [R`$x$ 的 L2 范数`, R`标量 $\ge0$`, 'norm of x', R`除掉它 = 把 $x$ 单位化`],
            ny: [R`$y$ 的 L2 范数`, R`标量 $\ge0$`, 'norm of y', R`同上`],
          }, { say: 'Cosine of x and y equals x transpose y over the norm of x times the norm of y.', gist: R`余弦 = **单位化后的点积**：$\cos(x,y)=\hat x^\top\hat y$，$\hat x=x/\|x\|_2$。` }),
          EQ(R`\|x-y\|_2^2=\|x\|_2^2+\|y\|_2^2-2\,x^\top y\ \overset{\|x\|=\|y\|=1}{=}\ 2-2\cos(x,y)`, 'The squared distance between x and y equals norm x squared plus norm y squared minus two x transpose y; for unit vectors it is two minus two cosine.'),
          NOTE('eng', R`检索的三种打分——最大内积（MIPS）、最大余弦、最小 L2 距离——在**向量都单位化**时给出**同一个排序**（上式右端只差一个单调变换）。不单位化时，点积会偏向范数大的文档向量；很多 embedding 模型因此在输出端做 L2 归一化。`),
          W('dotproj'),
          NUM({
            k: '计算', q: R`$x=(3,-4,12)$。$\|x\|_2=$ ?`,
            a: 13, tol: 1e-6, e: R`$\sqrt{9+16+144}=\sqrt{169}=13$。（$\|x\|_1=19$，$\|x\|_\infty=12$。）`,
          }),
          NUM({
            k: '计算', q: R`两个单位向量的余弦相似度为 $0.8$。它们的欧氏距离平方 $\|x-y\|_2^2=$ ?`,
            a: 0.4, tol: 1e-6, e: R`$2-2\cos=2-1.6=0.4$。`,
          }),
          MC({
            k: '概念', q: R`向量库里文档向量**未归一化**，查询用点积 $q^\top d$ 打分。下面哪个说法正确？`,
            o: [R`排序与余弦相同`, R`在方向相近时，范数更大的文档得分更高；排序可能与余弦不同`, R`排序与 L2 距离相同`, R`点积永远在 $[-1,1]$`],
            a: 1, e: R`$q^\top d=\|q\|\|d\|\cos$。$\|q\|$ 对所有文档相同不影响排序，但 $\|d\|$ 各不相同，所以点积排序 = 按 $\|d\|\cos$ 排序。只有单位化后三者才等价。`,
          }),
          MC({
            k: '读式', q: R`论文写“we constrain $\|W\|_2\le 1$”，$W$ 是矩阵。最可能的含义？`,
            o: [R`$W$ 的最大奇异值不超过 1（层是 1-Lipschitz 的）`, R`$W$ 所有元素平方和不超过 1`, R`$W$ 每个元素绝对值不超过 1`, R`$W$ 每列 L2 范数不超过 1`],
            a: 0, e: R`矩阵的 $\|\cdot\|_2$ 通常指谱范数（算子范数）$=\sigma_{\max}(W)=\max_{\|x\|=1}\|Wx\|$，控制“最大拉伸倍数”。元素平方和是 $\|W\|_F^2$。若论文没写下标，务必在 Notation 段确认。`,
          }),
          NUM({
            k: '计算', q: R`$A=\operatorname{diag}(3,4)$。$\|A\|_F-\|A\|_2=$ ?`,
            a: 1, tol: 1e-6, e: R`$\|A\|_F=\sqrt{9+16}=5$；对角矩阵的奇异值是对角元绝对值，$\|A\|_2=\sigma_{\max}=4$。差为 1，也验证了 $\|A\|_2\le\|A\|_F$。`,
          }),
        ],
      },
      /* ---------------- 2.3 ---------------- */
      {
        id: '2.3', title: '矩阵即线性映射', en: 'Matrices as linear maps', min: 25, t: ['2c'],
        blocks: [
          T`$A\in\mathbb{R}^{m\times n}$ 定义映射 $x\mapsto Ax$，$\mathbb{R}^n\to\mathbb{R}^m$。读 $Ax$ 的最有用视角是**列视角**：`,
          D(R`⟦Ax:Ax⟧ = ⟦c1:x_1⟧⟦a1:a_1⟧ + x_2 a_2 + \cdots + ⟦cn:x_n⟧⟦an:a_n⟧`, {
            Ax: [R`映射的输出`, R`$\mathbb{R}^m$`, 'A x', R`一定落在 $A$ 的列空间里`],
            c1: [R`第 1 个系数`, R`标量`, 'x one', R`输入向量的分量充当“配方”`],
            a1: [R`$A$ 的第 1 列`, R`$\mathbb{R}^m$`, 'a one', R`$=Ae_1$：第 1 个基向量被映到哪里`],
            cn: [R`第 $n$ 个系数`, R`标量`, 'x n', '—'],
            an: [R`$A$ 的第 $n$ 列`, R`$\mathbb{R}^m$`, 'a n', R`$=Ae_n$`],
          }, { say: 'A x equals x one a one plus x two a two plus dot dot dot plus x n a n.', gist: R`$Ax$ 是 $A$ 各列的线性组合。所以输出空间 = [[列空间|column space]] $\operatorname{col}(A)$；它的维数就是[[秩|rank]]。` }),
          TABLE(['概念', '一句话', '论文里的信号'], [
            [R`秩 $\operatorname{rank}A$`, '列空间维数 = 非零奇异值个数', R`“low-rank”、“$\operatorname{rank}(\Delta W)\le r$”`],
            [R`零空间 $\ker A$`, R`$Ax=0$ 的解；$\dim\ker A=n-\operatorname{rank}A$（秩–零化度定理）`, '“不可辨识方向”、“被投影丢掉的信息”'],
            [R`行列式 $\det A$`, '（方阵）有向体积缩放倍数；$=0$ ⇔ 不可逆', R`flows 里的 $\log|\det J|$`],
            [R`逆 $A^{-1}$`, R`$A^{-1}A=I$；仅方阵且 $\det\ne0$`, R`$(X^\top X)^{-1}$ 等闭式解`],
            [R`正交矩阵 $Q$`, R`$Q^\top Q=I$ ⇒ $Q^{-1}=Q^\top$，保持长度和夹角，$\det=\pm1$`, '旋转 / 反射，RoPE 的旋转矩阵'],
          ]),
          T`常用规则：$\det(AB)=\det A\det B$，$\det(A^{-1})=1/\det A$，$\det(cA)=c^n\det A$（$A$ 为 $n\times n$）；$\operatorname{rank}(AB)\le\min(\operatorname{rank}A,\operatorname{rank}B)$。最后一条就是“$W=BA$ 且中间维度为 $r$ ⇒ 秩 $\le r$”的依据。`,
          W('linmap'),
          MC({
            k: '概念', q: R`$A\in\mathbb{R}^{m\times n}$ 的秩为 $r$。$\{x: Ax=0\}$ 的维数？`,
            o: [R`$n-r$`, R`$m-r$`, R`$r$`, R`$\min(m,n)-r$`],
            a: 0, e: R`秩–零化度定理：$\dim\ker A+\operatorname{rank}A=n$（输入维数）。`,
          }),
          MC({
            k: '概念', q: R`非零向量 $u\in\mathbb{R}^m$，$v\in\mathbb{R}^n$。外积 $uv^\top$ 的秩？`,
            o: [R`1`, R`$\min(m,n)$`, R`$m$`, R`取决于 $u,v$ 的夹角`],
            a: 0, e: R`$uv^\top$ 的每一列都是 $u$ 的倍数（第 $j$ 列 $=v_ju$），列空间是 $\operatorname{span}(u)$，秩为 1。所以秩-$r$ 矩阵可写成 $r$ 个外积之和。`,
          }),
          NUM({
            k: '计算', q: R`$A\in\mathbb{R}^{3\times3}$，$\det A=2$。$\det(2A^{-1})=$ ?`,
            a: 4, tol: 1e-9, e: R`$\det(cM)=c^n\det M$：$2^3\cdot\det(A^{-1})=8\cdot\frac12=4$。`,
          }),
          MC({
            k: '概念', q: R`$Q\in\mathbb{R}^{d\times d}$ 满足 $Q^\top Q=I$。下面哪个**不一定**成立？`,
            o: [R`$\|Qx\|_2=\|x\|_2$`, R`$(Qx)^\top(Qy)=x^\top y$`, R`$Q^{-1}=Q^\top$`, R`$\det Q=1$`],
            a: 3, e: R`正交矩阵 $\det Q=\pm1$：反射矩阵（如交换两坐标）$\det=-1$。$\det Q=+1$ 的才是旋转。保长度、保内积、逆即转置都必然成立。`,
          }),
        ],
      },
      /* ---------------- 2.4 ---------------- */
      {
        id: '2.4', title: '正交投影与最小二乘', en: 'Orthogonal projection and least squares', min: 20, t: ['2c'],
        blocks: [
          T`把 $y\in\mathbb{R}^n$ 投影到 $X\in\mathbb{R}^{n\times k}$（列满秩）的列空间上：找列空间里离 $y$ 最近的点 $\hat y=X\hat\beta$。`,
          D(R`⟦P:P⟧ = ⟦X1:X⟧\,⟦inv:(X^\top X)^{-1}⟧\,⟦Xt:X^\top⟧`, {
            P: [R`投影矩阵（projection / hat matrix）`, R`$\mathbb{R}^{n\times n}$，秩 $k$`, 'P', R`$Py$ = $y$ 在 $\operatorname{col}(X)$ 上的正交投影`],
            X1: [R`把系数变回 $\mathbb{R}^n$ 中的点`, R`$n\times k$`, 'X', R`$X\hat\beta$`],
            inv: [R`Gram 矩阵的逆`, R`$k\times k$`, 'X transpose X inverse', R`列不正交时用来“去相关”；列满秩才存在`],
            Xt: [R`与各列做内积`, R`$k\times n$`, 'X transpose', R`$X^\top y$：$y$ 在每个列方向上的分量`],
          }, { say: 'P equals X times X transpose X inverse times X transpose.', gist: R`特例：投影到单位向量 $u$ 上，$P=uu^\top$（因为 $u^\top u=1$）。列正交归一（$X=Q$）时 $P=QQ^\top$。` }),
          T`性质（看到就该认出是投影）：$P^2=P$（[[幂等|idempotent]]），$P^\top=P$，特征值只有 0 和 1，$\operatorname{tr}P=\operatorname{rank}P=k$；$I-P$ 投影到正交补，残差 $(I-P)y\perp\operatorname{col}(X)$。`,
          DER({
            title: '最小二乘的正规方程',
            goal: R`求 $\hat\beta=\arg\min_\beta\|y-X\beta\|_2^2$，不用微积分，只用“残差与列空间正交”。`,
            steps: [
              [R`r = y - X\hat\beta \;\perp\; \operatorname{col}(X)`, R`最近点的特征：残差垂直于子空间（否则沿子空间再走一步还能更近）。`],
              [R`X^\top (y - X\hat\beta) = 0`, R`“垂直于每一列” ⇔ 与每一列内积为 0，写成矩阵就是 $X^\top r=0$。`],
              [R`X^\top X\,\hat\beta = X^\top y`, R`展开移项：[[正规方程|normal equations]]。`],
              [R`\hat\beta = (X^\top X)^{-1}X^\top y`, R`列满秩 ⇒ $X^\top X$ 可逆（它是正定的）。`],
              [R`\hat y = X\hat\beta = X(X^\top X)^{-1}X^\top y = P\,y`, R`拟合值就是 $y$ 的投影。第 3 章会用梯度 $\nabla_\beta=2X^\top(X\beta-y)=0$ 得到同一方程。`],
            ],
          }),
          NUM({
            k: '计算', q: R`$X\in\mathbb{R}^{100\times 5}$ 列满秩，$P=X(X^\top X)^{-1}X^\top$。$\operatorname{tr}(P)=$ ?`,
            a: 5, tol: 1e-9, e: R`投影矩阵的迹 = 秩 = 被投影子空间的维数 = 5（特征值为五个 1 和九十五个 0）。`,
          }),
          MC({
            k: '读式', q: R`$u$ 是单位向量。把 $x$ 投影到 $u$ 方向上的矩阵是？`,
            o: [R`$uu^\top$`, R`$u^\top u$`, R`$I-uu^\top$`, R`$u^\top x$`],
            a: 0, e: R`$uu^\top x=(u^\top x)\,u$：系数是 $u^\top x$，方向是 $u$。$u^\top u=1$ 是标量；$I-uu^\top$ 投影到与 $u$ 正交的超平面（去掉 $u$ 方向分量，常见于“去除某个偏置方向”的 embedding 去偏方法）。`,
          }),
          MS({
            k: '概念', q: R`$P$ 是到 $k$ 维子空间（$0<k<n$）的正交投影矩阵。选出所有正确的。`,
            o: [R`$P^2=P$`, R`$P^\top=P$`, R`$P$ 可逆`, R`$\|Py\|_2\le\|y\|_2$`, R`$(I-P)P=0$`],
            a: [0, 1, 3, 4], e: R`$k<n$ 时 $P$ 有零特征值，不可逆（投影丢信息）。$\|y\|^2=\|Py\|^2+\|(I-P)y\|^2$（勾股）⇒ $\|Py\|\le\|y\|$。$(I-P)P=P-P^2=0$。`,
          }),
        ],
      },
      /* ---------------- 2.5 ---------------- */
      {
        id: '2.5', title: '特征分解、谱定理与半正定', en: 'Eigendecomposition, spectral theorem, PSD', min: 25, t: ['2d'],
        blocks: [
          T`$Av=\lambda v$（$v\ne0$）：$v$ 是只被缩放、不被转向的方向。一般方阵未必可对角化，特征值可能是复数（旋转矩阵就是）。但 ML 里大多数关键矩阵——协方差、Hessian、Gram、核矩阵——都是**对称的**，而对称矩阵有最好的结构：`,
          D(R`⟦A:A⟧ = ⟦Q:Q⟧\,⟦L:\Lambda⟧\,⟦Qt:Q^\top⟧ = ⟦sum:\sum_{i=1}^{d}⟧ ⟦li:\lambda_i⟧\, ⟦qq:q_i q_i^\top⟧`, {
            A: [R`对称矩阵`, R`$\mathbb{R}^{d\times d}$，$A=A^\top$`, 'A', R`如协方差 $\Sigma$、Hessian $H$`],
            Q: [R`特征向量按列排成的正交矩阵`, R`$d\times d$，$Q^\top Q=I$`, 'Q', R`新坐标系（主轴）`],
            L: [R`特征值对角阵`, R`$\operatorname{diag}(\lambda_1,\dots,\lambda_d)$`, 'capital lambda', R`各主轴上的缩放；对称 ⇒ 全为实数`],
            Qt: [R`转到特征坐标`, R`$d\times d$`, 'Q transpose', R`$Q^\top x$ = $x$ 在各特征向量上的坐标`],
            sum: [R`对特征对求和`, R`$i$ 是哑指标`, 'sum over i', R`谱分解：秩-1 投影的加权和`],
            li: [R`第 $i$ 个特征值`, R`实数标量`, 'lambda i', R`方向 $q_i$ 上的缩放倍数`],
            qq: [R`到 $q_i$ 方向的投影`, R`$d\times d$，秩 1`, 'q i q i transpose', R`单位向量的外积`],
          }, { say: 'A equals Q Lambda Q transpose, equals the sum over i of lambda i q i q i transpose.', gist: R`[[谱定理|spectral theorem]]：实对称矩阵可被正交矩阵对角化。读法：先转到主轴坐标（$Q^\top$），各轴缩放（$\Lambda$），再转回（$Q$）。` }),
          T`推论：$\operatorname{tr}A=\sum_i\lambda_i$，$\det A=\prod_i\lambda_i$，$A^k=Q\Lambda^kQ^\top$，$A^{-1}=Q\Lambda^{-1}Q^\top$；[[瑞利商|Rayleigh quotient]] $\max_{\|x\|=1}x^\top Ax=\lambda_{\max}$。

[[半正定|positive semidefinite, PSD]]，记 $A\succeq0$。对称 $A$ 下以下等价：
- $x^\top Ax\ge0$ 对所有 $x$ 成立；
- 所有特征值 $\lambda_i\ge0$；
- 存在 $B$ 使 $A=B^\top B$。

正定 $A\succ0$：严格 $>0$（$x\ne0$），全部 $\lambda_i>0$，可逆。$A\succeq B$ 的意思是 $A-B\succeq0$（[[Loewner 序|Loewner order]]），**不是**逐元素比较。`,
          W('quadform'),
          DER({
            title: '协方差矩阵一定半正定',
            goal: R`$\Sigma=\mathbb{E}\big[(x-\mu)(x-\mu)^\top\big]$，证明对任意 $v$，$v^\top\Sigma v\ge0$。`,
            steps: [
              [R`v^\top\Sigma v = v^\top\,\mathbb{E}\big[(x-\mu)(x-\mu)^\top\big]\,v`, R`代入定义。`],
              [R`= \mathbb{E}\big[v^\top (x-\mu)(x-\mu)^\top v\big]`, R`$v$ 是常数，可移进期望（线性性）。`],
              [R`= \mathbb{E}\big[\big(v^\top (x-\mu)\big)^2\big]`, R`$v^\top(x-\mu)$ 是标量 $s$，$(x-\mu)^\top v$ 也是同一个 $s$，乘积为 $s^2$。`],
              [R`= \operatorname{Var}(v^\top x)\ \ge\ 0`, R`标量随机变量 $v^\top x$ 的方差。`],
            ],
            end: R`含义：$v^\top\Sigma v$ 是数据**沿方向 $v$ 的方差**。最大化它（$\|v\|=1$）得到 $\lambda_{\max}$ 与第一主成分——这就是 PCA。样本协方差 $\frac1n X_c^\top X_c$（$X_c$ 已中心化）同理是 $B^\top B$ 形式。`,
          }),
          NUM({
            k: '计算', q: R`$A=\begin{bmatrix}2&1\\1&2\end{bmatrix}$ 的最大特征值？`,
            a: 3, tol: 1e-9, e: R`$\operatorname{tr}=4=\lambda_1+\lambda_2$，$\det=3=\lambda_1\lambda_2$ ⇒ $\lambda=3,1$。对应特征向量 $(1,1)/\sqrt2$ 与 $(1,-1)/\sqrt2$。`,
          }),
          MC({
            k: '概念', q: R`$A=\begin{bmatrix}1&2\\2&1\end{bmatrix}$ 是？`,
            o: [R`正定`, R`半正定但不正定`, R`不定（有正有负特征值）`, R`负定`],
            a: 2, e: R`$\operatorname{tr}=2$，$\det=1-4=-3<0$ ⇒ 两特征值异号（$3$ 与 $-1$）。所有元素为正**不**意味着正定：取 $x=(1,-1)$，$x^\top Ax=1-4+1=-2<0$。`,
          }),
          MC({
            k: '读式', q: R`论文写 “$\nabla^2\mathcal{L}(\theta)\succeq 0$ for all $\theta$”。它在说什么？`,
            o: [R`Hessian 在每一点半正定，即 $\mathcal{L}$ 是凸函数`, R`Hessian 每个元素非负`, R`梯度非负`, R`损失非负`],
            a: 0, e: R`$\succeq$ 是 Loewner 序：$\nabla^2\mathcal{L}-0$ 半正定。二阶可微函数凸 ⇔ Hessian 处处半正定。元素非负是完全不同的（也不蕴含）条件。`,
          }),
          MC({
            k: '概念', q: R`对称矩阵 $A$ 的特征值为 $5,2,-1$。$\max_{\|x\|_2=1}x^\top Ax=$ ?`,
            o: [R`$5$`, R`$6$`, R`$\sqrt{30}$`, R`$-1$`],
            a: 0, e: R`瑞利商的最大值是 $\lambda_{\max}$，在对应单位特征向量处取到；最小值是 $\lambda_{\min}=-1$。`,
          }),
        ],
      },
      /* ---------------- 2.6 ---------------- */
      {
        id: '2.6', title: 'SVD 与低秩近似', en: 'SVD and low-rank approximation', min: 30, t: ['2e'],
        blocks: [
          T`特征分解只适用于方阵、且需要对称才好用。[[奇异值分解|singular value decomposition, SVD]] 对**任意** $m\times n$ 矩阵成立：`,
          D(R`⟦A:A⟧ = ⟦U:U⟧\,⟦S:\Sigma⟧\,⟦Vt:V^\top⟧ = \sum_{i=1}^{r} ⟦si:\sigma_i⟧\, ⟦uv:u_i v_i^\top⟧`, {
            A: [R`任意矩阵`, R`$\mathbb{R}^{m\times n}$，秩 $r$`, 'A', R`如权重矩阵、数据矩阵`],
            U: [R`左奇异向量（列正交归一）`, R`$m\times m$（或精简形式 $m\times r$）`, 'U', R`输出空间的正交基；前 $r$ 列张成 $\operatorname{col}(A)$`],
            S: [R`奇异值“对角”阵`, R`$m\times n$，对角线 $\sigma_1\ge\sigma_2\ge\dots\ge0$`, 'capital sigma', R`各方向的拉伸倍数。别和协方差 $\Sigma$ 混淆`],
            Vt: [R`右奇异向量的转置`, R`$n\times n$（或 $r\times n$）`, 'V transpose', R`输入空间的正交基`],
            si: [R`第 $i$ 个奇异值`, R`标量 $\ge0$`, 'sigma i', R`$\sigma_i=\sqrt{\lambda_i(A^\top A)}$`],
            uv: [R`秩-1 分量`, R`$m\times n$`, 'u i v i transpose', R`$A$ 是 $r$ 个秩-1 矩阵的加权和`],
          }, { say: 'A equals U Sigma V transpose, equals the sum over i of sigma i u i v i transpose.', gist: R`几何读法：$V^\top$ 旋转输入 → $\Sigma$ 沿坐标轴拉伸 → $U$ 旋转到输出。$Av_i=\sigma_iu_i$。` }),
          T`把奇异值和前面的量连起来：$\operatorname{rank}A$ = 非零 $\sigma_i$ 个数；$\|A\|_2=\sigma_1$；$\|A\|_F^2=\sum_i\sigma_i^2$；对称半正定矩阵的 SVD 就是它的特征分解。`,
          EQ(R`A_k=\sum_{i=1}^{k}\sigma_i u_i v_i^\top,\qquad \min_{\operatorname{rank}(B)\le k}\|A-B\|_F^2=\|A-A_k\|_F^2=\sum_{i>k}\sigma_i^2`, 'A k is the sum of the first k terms; the minimum over rank-k matrices B of the squared Frobenius error is attained at A k and equals the sum of the discarded squared singular values.', R`[[Eckart–Young 定理|Eckart–Young theorem]]；谱范数版本：$\|A-A_k\|_2=\sigma_{k+1}$。`),
          W('svdimg'),
          NOTE('paper', R`**LoRA** 冻结 $W_0\in\mathbb{R}^{d\times k}$，只训练低秩增量 $\Delta W=BA$，$B\in\mathbb{R}^{d\times r}$，$A\in\mathbb{R}^{r\times k}$，$r\ll\min(d,k)$。由 $\operatorname{rank}(BA)\le r$，增量至多秩 $r$；参数量从 $dk$ 降到 $r(d+k)$。动机正是“微调所需的更新近似低秩”——即 $\Delta W$ 的奇异值谱衰减很快（第 7、9 章）。`),
          NOTE('key', R`**PCA = 中心化数据矩阵的 SVD**。$X_c\in\mathbb{R}^{n\times d}$（行样本），$X_c=U\Sigma V^\top$：主方向是 $V$ 的列，样本协方差 $\frac1n X_c^\top X_c=V\frac{\Sigma^\top\Sigma}{n}V^\top$，沿 $v_i$ 的方差为 $\sigma_i^2/n$。`),
          NUM({
            k: '计算', q: R`$A$ 的奇异值为 $5,3,2,1$。最优秩-2 近似的 $\|A-A_2\|_F^2=$ ?`,
            a: 5, tol: 1e-9, e: R`丢掉 $\sigma_3=2,\sigma_4=1$：$4+1=5$。相对误差 $\sqrt{5/39}\approx0.36$（$\|A\|_F^2=25+9+4+1=39$）。`,
          }),
          NUM({
            k: '计算', q: R`同上，最优秩-2 近似的**谱范数**误差 $\|A-A_2\|_2=$ ?`,
            a: 2, tol: 1e-9, e: R`$\|A-A_k\|_2=\sigma_{k+1}=\sigma_3=2$。`,
          }),
          NUM({
            k: '计算', q: R`LoRA：$d=k=4096$，$r=8$。$B$ 与 $A$ 的可训练参数总数？`,
            a: 65536, tol: 0.5, e: R`$r(d+k)=8\times8192=65536$，约为 $dk\approx1.68\times10^7$ 的 $0.39\%$。`,
          }),
          MC({
            k: '概念', q: R`下列哪个是 $A$ 的**最优秩-1 近似**（Frobenius 意义下）？`,
            o: [R`$\sigma_1 u_1 v_1^\top$`, R`$\sigma_1 u_1 u_1^\top$`, R`$\lambda_{\max}q_1q_1^\top$（$A$ 非对称时）`, R`把 $A$ 中除最大元素外全置零`],
            a: 0, e: R`Eckart–Young：截断 SVD 取第一项。非方阵或非对称时特征分解不适用；$u_1u_1^\top$ 形状是 $m\times m$，不对。`,
          }),
        ],
      },
      /* ---------------- 2.7 ---------------- */
      {
        id: '2.7', title: '迹技巧与各种乘积', en: 'Trace tricks and products', min: 25, t: ['2f'],
        blocks: [
          TABLE(['写法', '名称', '形状', '定义 / 要点'], [
            [R`$x^\top y$`, '内积', '标量', R`$\sum_i x_iy_i$`],
            [R`$xy^\top$`, '外积 outer product', R`$m\times n$`, R`$(xy^\top)_{ij}=x_iy_j$，秩 1`],
            [R`$A\odot B$`, 'Hadamard（逐元素）积', '与 $A$ 相同', R`$(A\odot B)_{ij}=A_{ij}B_{ij}$；门控、mask`],
            [R`$A\otimes B$`, 'Kronecker 积', R`$(mp)\times(nq)$`, R`块矩阵 $[A_{ij}B]$；K-FAC、结构化矩阵`],
            [R`$\operatorname{diag}(v)$`, '向量→对角阵', R`$d\times d$`, R`$\operatorname{diag}(v)\,x=v\odot x$`],
            [R`$\operatorname{diag}(A)$`, '矩阵→对角线向量', R`$d$`, '同一个记号两种用法，看参数类型'],
            [R`$\operatorname{vec}(A)$`, '按列堆叠', R`$mn$`, R`$\operatorname{vec}(AXB)=(B^\top\otimes A)\operatorname{vec}(X)$`],
            [R`$[x;\,y]$ 或 $[x\,\|\,y]$`, '拼接 concatenation', R`$m+n$`, R`有的论文用 $\oplus$ 表示拼接`],
          ]),
          T`[[迹|trace]] $\operatorname{tr}A=\sum_iA_{ii}$。它的价值在于**把标量改写成矩阵形式**，然后利用两条规则：

- 循环不变：$\operatorname{tr}(AB)=\operatorname{tr}(BA)$，$\operatorname{tr}(ABC)=\operatorname{tr}(CAB)=\operatorname{tr}(BCA)$（只能循环移位，不能任意交换）。$A\in\mathbb{R}^{m\times n},B\in\mathbb{R}^{n\times m}$ 时 $AB$ 是 $m\times m$ 而 $BA$ 是 $n\times n$，迹仍相等。
- 标量的迹是它自己：$x^\top Ax=\operatorname{tr}(x^\top Ax)=\operatorname{tr}(Axx^\top)$。

再加上 $\|A\|_F^2=\operatorname{tr}(A^\top A)=\sum_i\sigma_i^2$ 与 $\langle A,B\rangle_F=\operatorname{tr}(A^\top B)=\sum_{ij}A_{ij}B_{ij}$。`,
          D(R`⟦E:\mathbb{E}\big[x^\top A x\big]⟧ = ⟦tr:\operatorname{tr}(⟦A:A⟧⟦S:\Sigma⟧)⟧ + ⟦m:\mu^\top A\mu⟧`, {
            E: [R`二次型的期望`, R`标量`, 'expectation of x transpose A x', R`$x$ 是随机向量，均值 $\mu$、协方差 $\Sigma$；不要求高斯`],
            tr: [R`来自波动的部分`, R`标量`, 'trace of A Sigma', R`$A$ 与协方差的 Frobenius 内积（$A$ 对称时）`],
            A: [R`固定矩阵`, R`$d\times d$`, 'A', '—'],
            S: [R`协方差`, R`$d\times d$，PSD`, 'Sigma', '—'],
            m: [R`来自均值的部分`, R`标量`, 'mu transpose A mu', R`$x$ 没有随机性时只剩这一项`],
          }, { say: 'The expectation of x transpose A x equals trace of A Sigma plus mu transpose A mu.', gist: R`迹技巧的标准用例：在 VAE/扩散的 KL、二次损失的期望里反复出现。` }),
          DER({
            title: R`$\mathbb{E}[x^\top Ax]=\operatorname{tr}(A\Sigma)+\mu^\top A\mu$`,
            steps: [
              [R`x^\top A x = \operatorname{tr}(x^\top A x) = \operatorname{tr}(A\,x x^\top)`, R`标量等于自身的迹；循环移位把 $x^\top$ 挪到最后。`],
              [R`\mathbb{E}[x^\top A x] = \operatorname{tr}\big(A\,\mathbb{E}[x x^\top]\big)`, R`迹和期望都是线性的，可交换；$A$ 是常数。`],
              [R`\mathbb{E}[x x^\top] = \Sigma + \mu\mu^\top`, R`由 $\Sigma=\mathbb{E}[(x-\mu)(x-\mu)^\top]=\mathbb{E}[xx^\top]-\mu\mu^\top$。`],
              [R`\operatorname{tr}(A\Sigma) + \operatorname{tr}(A\mu\mu^\top) = \operatorname{tr}(A\Sigma) + \mu^\top A\mu`, R`第二项再用一次循环移位。`],
            ],
          }),
          MC({
            k: '找错', q: R`以下哪个等式**一般不成立**？（形状都匹配）`,
            o: [R`$\operatorname{tr}(ABC)=\operatorname{tr}(BAC)$`, R`$\operatorname{tr}(ABC)=\operatorname{tr}(CAB)$`, R`$\operatorname{tr}(AB)=\operatorname{tr}(BA)$`, R`$\operatorname{tr}(A^\top)=\operatorname{tr}(A)$`],
            a: 0, e: R`迹只对**循环移位**不变。$BAC$ 不是 $ABC$ 的循环移位（$ABC\to BCA\to CAB$）。`,
          }),
          NUM({
            k: '计算', q: R`$u=(1,2,3)$，$v=(4,5,6)$。$\operatorname{tr}(uv^\top)=$ ?`,
            a: 32, tol: 1e-9, e: R`$\operatorname{tr}(uv^\top)=\operatorname{tr}(v^\top u)=v^\top u=4+10+18=32$：外积的迹 = 内积。`,
          }),
          MC({
            k: '形状', q: R`$A\in\mathbb{R}^{2\times3}$，$B\in\mathbb{R}^{4\times5}$。$A\otimes B$ 的形状？`,
            o: [R`$8\times15$`, R`$6\times20$`, R`$2\times3$`, R`未定义（形状不匹配）`],
            a: 0, e: R`Kronecker 积对形状无要求：$(2\cdot4)\times(3\cdot5)$。$A\otimes B$ 是把 $A_{ij}B$ 排成 $2\times3$ 的块。`,
          }),
          MC({
            k: '翻译', q: R`$h=\sigma(z)\odot\tanh(c)$ 中的 $\odot$ 在做什么？`,
            o: [R`逐元素相乘：一个门向量按分量缩放另一个向量`, R`矩阵乘法`, R`内积，结果是标量`, R`外积，结果是矩阵`],
            a: 0, e: R`$\odot$ 是 Hadamard 积，两边同形状、结果同形状。门控（LSTM、GLU 类结构）里 $\sigma(\cdot)\in(0,1)^d$ 决定每个分量“放行多少”。`,
          }),
        ],
      },
      /* ---------------- 2.8 ---------------- */
      {
        id: '2.8', title: '张量与 einsum 指标记法', en: 'Tensors and einsum notation', min: 20, t: ['2g', '2a'],
        blocks: [
          T`超过两维时，矩阵记号不够用，论文会改用**指标记法**：写出每个元素怎么算，求和的指标就是被收缩（contract）掉的维度。这与 {{torch.einsum}} 一一对应——einsum 字符串里**出现在输入、但不出现在输出**的字母被求和。`,
          D(R`⟦S:S_{bhij}⟧ = ⟦sc:\frac{1}{\sqrt{d_h}}⟧ ⟦sum:\sum_{c=1}^{d_h}⟧ ⟦Q:Q_{bhic}⟧\,⟦K:K_{bhjc}⟧`, {
            S: [R`注意力分数`, R`$B\times h\times n\times n$`, 'S b h i j', R`第 $b$ 个样本、第 $h$ 个头里 query $i$ 对 key $j$ 的分数`],
            sc: [R`缩放`, R`标量`, 'one over root d h', R`第 7 章解释为什么除以 $\sqrt{d_h}$`],
            sum: [R`对特征维求和（收缩）`, R`绑定 $c$`, 'sum over c', R`$c$ 不出现在左边 ⇒ 被消掉`],
            Q: [R`query 张量的元素`, R`$Q\in\mathbb{R}^{B\times h\times n\times d_h}$`, 'Q b h i c', R`自由指标 $b,h,i$ 与 $S$ 共享`],
            K: [R`key 张量的元素`, R`$K\in\mathbb{R}^{B\times h\times n\times d_h}$`, 'K b h j c', R`$j$ 只在这里和左边出现`],
          }, { say: 'S b h i j equals one over root d h times the sum over c of Q b h i c times K b h j c.', gist: R`einsum：{{einsum('bhic,bhjc->bhij', Q, K) / sqrt(d_h)}}。矩阵记号写作 $QK^\top/\sqrt{d_h}$（对最后两维）。` }),
          TABLE(['einsum', '指标式', '矩阵记号'], [
            [R`{{i,i->}}`, R`$\sum_i x_iy_i$`, R`$x^\top y$`],
            [R`{{i,j->ij}}`, R`$x_iy_j$`, R`$xy^\top$`],
            [R`{{ij,jk->ik}}`, R`$\sum_j A_{ij}B_{jk}$`, R`$AB$`],
            [R`{{bij,bjk->bik}}`, R`$\sum_j A_{bij}B_{bjk}$`, '批量矩阵乘（bmm）'],
            [R`{{ii->}}`, R`$\sum_i A_{ii}$`, R`$\operatorname{tr}A$`],
            [R`{{ij,ij->}}`, R`$\sum_{ij}A_{ij}B_{ij}$`, R`$\operatorname{tr}(A^\top B)$`],
            [R`{{bnd,de->bne}}`, R`$\sum_d X_{bnd}W_{de}$`, R`对每个 token 的线性层 $XW$`],
            [R`{{bhij,bhjc->bhic}}`, R`$\sum_j A_{bhij}V_{bhjc}$`, R`注意力加权求和 $AV$`],
          ]),
          MC({
            k: '形状', q: R`$Q,K$ 形状均为 $(2,8,128,64)$。{{einsum('bhid,bhjd->bhij', Q, K)}} 的形状？`,
            o: [R`$(2,8,128,128)$`, R`$(2,8,64,64)$`, R`$(2,8,128,64)$`, R`$(128,128)$`],
            a: 0, e: R`输出指标 $b,h,i,j$：$2,8,128,128$。$d$（64）被求和掉。`,
          }),
          MC({
            k: '翻译', q: R`查询矩阵 $Q\in\mathbb{R}^{n\times d}$，文档矩阵 $D\in\mathbb{R}^{m\times d}$。{{einsum('nd,md->nm', Q, D)}} 是什么？`,
            o: [R`$QD^\top$：每个查询对每个文档的点积分数`, R`$Q^\top D$`, R`$Q\odot D$`, R`逐行的 L2 距离`],
            a: 0, e: R`$S_{nm}=\sum_d Q_{nd}D_{md}=(QD^\top)_{nm}$。这就是暴力（exact）检索的打分矩阵。`,
          }),
          NUM({
            k: '计算', q: R`上题中 $n=1000$ 个查询、$m=10^6$ 个文档、$d=768$。暴力打分需要多少次乘加？请以 $10^9$ 为单位作答。`,
            a: 768, tol: 1, e: R`$(n\times d)(d\times m)$ 需 $n\cdot m\cdot d=10^3\cdot10^6\cdot768=7.68\times10^{11}$ 次乘加 $=768\times10^9$。这就是为什么大规模检索用近似最近邻（ANN）索引（第 7 章）。`,
          }),
          MC({
            k: '读式', q: R`$$y_{bt}=\sum_{s\le t}A_{bts}\,v_{bs}$$ 对应哪个 einsum（再加一个因果 mask）？`,
            o: [R`{{bts,bs->bt}}`, R`{{bts,bt->bs}}`, R`{{bst,bs->bt}}`, R`{{bts,bs->bts}}`],
            a: 0, e: R`被求和的是 $s$，输出保留 $b,t$。$s\le t$ 这个范围约束在 einsum 里表达不了，实现上靠把 $A_{bts}$ 在 $s>t$ 处置零（mask）。`,
          }),
        ],
      },
    ],
    checkpoint: [
      MC({ t: ['2a'], k: '形状', q: R`$H\in\mathbb{R}^{B\times n\times d}$，$W\in\mathbb{R}^{d\times k}$。批量乘积 $HW$ 的形状？`, o: [R`$B\times n\times k$`, R`$B\times d\times k$`, R`$n\times k$`, R`未定义`], a: 0, e: R`$W$ 对每个 $(b,n)$ 位置的 $d$ 维向量做同一个线性映射：{{bnd,dk->bnk}}。` }),
      MC({ t: ['2a'], k: '形状', q: R`$X\in\mathbb{R}^{n\times d}$。$\mathbf{1}_n^\top X$ 是？`, o: [R`$1\times d$ 行向量：各列（特征）之和`, R`$n\times1$：各行之和`, R`标量`, R`$d\times n$`], a: 0, e: R`$(1\times n)(n\times d)=1\times d$。对行求和、保留列。` }),
      NUM({ t: ['2b'], k: '计算', q: R`$x,y$ 为单位向量，$\|x-y\|_2=1$。$\cos(x,y)=$ ?`, a: 0.5, tol: 1e-6, e: R`$\|x-y\|^2=2-2\cos$ ⇒ $1=2-2\cos$ ⇒ $\cos=0.5$（夹角 $60^\circ$）。` }),
      MC({ t: ['2b'], k: '概念', q: R`对任意 $x\in\mathbb{R}^d$，下面哪条恒成立？`, o: [R`$\|x\|_\infty\le\|x\|_2\le\|x\|_1$`, R`$\|x\|_1\le\|x\|_2\le\|x\|_\infty$`, R`$\|x\|_2\le\|x\|_\infty$`, R`$\|x\|_1\le\|x\|_\infty$`], a: 0, e: R`最大分量 ≤ 欧氏长度 ≤ 绝对值之和。例 $x=(1,1)$：$1\le\sqrt2\le2$。` }),
      MC({ t: ['2c'], k: '概念', q: R`$P$ 是正交投影矩阵。对任意 $y$，下面哪条成立？`, o: [R`$Py\perp(I-P)y$`, R`$Py=y$`, R`$\|Py\|>\|y\|$ 可能发生`, R`$P$ 的特征值可以是 $2$`], a: 0, e: R`$(Py)^\top(I-P)y=y^\top P(I-P)y=y^\top(P-P^2)y=0$（用了 $P^\top=P$，$P^2=P$）。` }),
      NUM({ t: ['2c'], k: '计算', q: R`$W=BA$，$B\in\mathbb{R}^{4096\times16}$，$A\in\mathbb{R}^{16\times4096}$。$\operatorname{rank}W$ 的最大可能值？`, a: 16, tol: 1e-9, e: R`$\operatorname{rank}(BA)\le\min(\operatorname{rank}B,\operatorname{rank}A)\le16$，一般位置下取等。` }),
      MC({ t: ['2c'], k: '概念', q: R`$Q$ 是正交矩阵。$Q^{-1}=$ ?`, o: [R`$Q^\top$`, R`$Q$`, R`$-Q$`, R`不一定存在`], a: 0, e: R`$Q^\top Q=I$ 即 $Q^\top$ 是左逆；方阵的左逆也是右逆。` }),
      MC({ t: ['2d'], k: '概念', q: R`下面哪个矩阵是半正定的？`, o: [R`$\begin{bmatrix}2&-1\\-1&2\end{bmatrix}$`, R`$\begin{bmatrix}1&2\\2&1\end{bmatrix}$`, R`$\begin{bmatrix}0&1\\1&0\end{bmatrix}$`, R`$\begin{bmatrix}-1&0\\0&2\end{bmatrix}$`], a: 0, e: R`$\begin{bmatrix}2&-1\\-1&2\end{bmatrix}$：$\operatorname{tr}=4,\det=3$ ⇒ 特征值 $3,1>0$，正定（当然半正定）。其余三者 $\det<0$，特征值异号。` }),
      MC({ t: ['2d'], k: '翻译', q: R`$A=\sum_i\lambda_iq_iq_i^\top$（$A$ 对称，$q_i$ 正交归一）。$Ax$ 的计算可读作？`, o: [R`把 $x$ 分解到各主轴上，第 $i$ 个分量乘以 $\lambda_i$，再加回来`, R`把 $x$ 旋转 $\lambda_i$ 度`, R`把 $x$ 的每个元素乘以 $\lambda_i$`, R`$x$ 与所有 $q_i$ 的内积之和`], a: 0, e: R`$Ax=\sum_i\lambda_i(q_i^\top x)\,q_i$：坐标 $q_i^\top x$ 被缩放 $\lambda_i$ 倍。` }),
      NUM({ t: ['2e'], k: '计算', q: R`$A$ 的奇异值为 $10,6,3,1$。最优秩-1 近似的 $\|A-A_1\|_F^2=$ ?`, a: 46, tol: 1e-9, e: R`$6^2+3^2+1^2=36+9+1=46$。` }),
      MC({ t: ['2e'], k: '读式', q: R`下面哪个是 Eckart–Young 定理的正确陈述？`, o: [R`$\min_{\operatorname{rank}B\le k}\|A-B\|_F=\sqrt{\sum_{i>k}\sigma_i^2}$，在截断 SVD 处取到`, R`$\min_{\operatorname{rank}B\le k}\|A-B\|_F=\sigma_k$`, R`最优秩-$k$ 近似是保留 $A$ 中绝对值最大的 $k$ 个元素`, R`最优秩-$k$ 近似是保留前 $k$ 个特征值（任意方阵）`], a: 0, e: R`Frobenius 误差平方 = 被丢弃奇异值平方和；谱范数误差 $=\sigma_{k+1}$（不是 $\sigma_k$）。` }),
      NUM({ t: ['2e', '2b'], k: '计算', q: R`$A=\begin{bmatrix}1&2\\2&4\end{bmatrix}$。$\|A\|_2=$ ?`, a: 5, tol: 1e-6, e: R`$A=uu^\top$，$u=(1,2)$，秩 1。秩-1 矩阵唯一的非零奇异值 $\sigma_1=\|u\|\|u\|=5$；也等于 $\|A\|_F=\sqrt{1+4+4+16}=5$。` }),
      MC({ t: ['2f'], k: '读式', q: R`$x\sim(\mu,\Sigma)$（不必高斯）。$\mathbb{E}\|x\|_2^2=$ ?`, o: [R`$\operatorname{tr}\Sigma+\|\mu\|_2^2$`, R`$\|\mu\|_2^2$`, R`$\operatorname{tr}\Sigma$`, R`$\det\Sigma+\|\mu\|^2$`], a: 0, e: R`取 $A=I$：$\mathbb{E}[x^\top x]=\operatorname{tr}(\Sigma)+\mu^\top\mu$。例：$x\sim\mathcal{N}(0,I_d)$ 时 $\mathbb{E}\|x\|^2=d$——高维高斯样本集中在半径 $\sqrt d$ 的球壳附近。` }),
      MC({ t: ['2f'], k: '概念', q: R`$\operatorname{diag}(v)\,x$ 等于？`, o: [R`$v\odot x$`, R`$v^\top x$`, R`$vx^\top$`, R`$v\otimes x$`], a: 0, e: R`对角阵乘向量 = 逐元素缩放。实现上永远不要真的构造 $\operatorname{diag}(v)$。` }),
      MC({ t: ['2g'], k: '翻译', q: R`{{einsum('bqd,bkd->bqk', A, B)}} 等价于？`, o: [R`对每个 $b$ 计算 $A_bB_b^\top$`, R`对每个 $b$ 计算 $A_b^\top B_b$`, R`$A\odot B$`, R`对所有 $b$ 求和后的 $AB^\top$`], a: 0, e: R`$d$ 被收缩，$b$ 保留（批维），$q,k$ 是输出的行列：批量的 $AB^\top$。` }),
      MC({ t: ['2g'], k: '翻译', q: R`{{einsum('ij,ij->', A, B)}} 等于？`, o: [R`$\operatorname{tr}(A^\top B)$`, R`$\operatorname{tr}(AB)$`, R`$AB^\top$`, R`$A\odot B$`], a: 0, e: R`$\sum_{ij}A_{ij}B_{ij}$ 是 Frobenius 内积 $\operatorname{tr}(A^\top B)$。$\operatorname{tr}(AB)=\sum_{ij}A_{ij}B_{ji}$，指标顺序不同。` }),
    ],
  });
})();
