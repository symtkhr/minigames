#!/bin/node

// 重複順列生成
const generateRepPermutation = (lot, draw) => [...Array(lot.length ** draw)].map((_,i) =>
    [...Array(draw)].map((_,n) => parseInt(i / (lot.length ** n)) % lot.length).reverse().map(id => lot[id]));

// 省括弧
const omitParentheses = (eq) => {
    [...Array(eq.split("(").length)].some(v => {
        let eq0 = eq.replace(/[^/]\([0-9/*]+\)/g,c=>c[0]+c.slice(2,-1)).replace(/\([0-9]+\)/,c=>c.slice(1,-1));
        if (eq0 == eq) return true;
        eq = eq0;
    });
    return eq;
};

const find_operation_v1 = (value, target) => {
    let found = false;
    // 順列作成
    const generatePermutation = (vals) => (vals.length == 1) ?
          vals.map(v => [v]) :
          vals.map((v,i) => generatePermutation([...vals.slice(0, i), ...vals.slice(i + 1)]).map(perm => [v, ...perm]))
          .reduce((flat,perm) => [...flat, ...perm],[]);

    // 考えられる演算パターン
    const ops = generateRepPermutation("+-*/_:".split(""), value.length - 1);

    // 配列valsの先頭から四則演算を当てはめる
    let calc = (vals) => ops.some(op => {
        let eqs = vals.map((v,i) => ({v:v, op:(0 < i) ? op[i-1] : null}));
        let sum = eqs.reduce((sum, e) => {
            let op = e.op;
            if (op == "+") return sum + e.v;
            if (op == "-") return sum - e.v;
            if (op == "*") return sum * e.v;
            if (op == "/") return sum / e.v;
            if (op == "_") return e.v - sum;
            if (op == ':') return e.v / sum;
            return e.v;
        }, 0);
        // 丸め誤差対策
        if (1e-9 < Math.abs(sum - target)) return;
        found = dump_result(eqs);
        return true;
    });
    const dump_result = (eqs) => {
        let eq = eqs.slice(1).reduce((eq, e) => {
            let op = e.op;
            if (op == ":") return e.v + "/(" + eq + ")";
            if (op == "_") return e.v + "-(" + eq + ")";
            if (op == "*" || op == "/") return "(" + eq + ")" + op + e.v;
            return eq + op + e.v;
        }, eqs[0].v.toString());
        return omitParentheses(eq) + "=" + target;
    }
    generatePermutation(value).find(vals => calc(vals));
    return found;
};

const find_operation_v2 = (value, target) => {
    let found = false;

    // トーナメント作成
    const generateTournament = (players, tournament = []) => {
        // トーナメント完成
        if (found) return;
        if (players.length == 1) {
            found = calc(tournament);
            return;
        }
        // playersから2人選んで対戦
        players.map((p1, i) => players.slice(i + 1).map((p2, j) => generateTournament(
            [
                ...players.slice(0, i),
                ...players.slice(i + 1, j + i + 1),
                ...players.slice(j + i + 2),         // p1,p2以外のplayer
                "M" + tournament.length.toString(),  // p1 vs p2の結果
            ],
            [...tournament, [p1, p2]] // 対戦履歴
        )));
    };

    // 考えられる演算パターン
    const ops = generateRepPermutation("+-*/_:".split(""), value.length - 1);

    // トーナメントに四則演算を当てはめる
    const calc = (matches) => {
        let op = ops.find(ops0 => {
            let mresults = matches.reduce((ret, m, i) => {
                let op = ops0[i];
                m = m.map(p => p[0] == "M" ? ret[parseInt(p.slice(1))] : p);
                if (op == "+") return [...ret, m[0] + m[1]];
                if (op == "-") return [...ret, m[0] - m[1]];
                if (op == "*") return [...ret, m[0] * m[1]];
                if (op == "/") return [...ret, m[0] / m[1]];
                if (op == "_") return [...ret, m[1] - m[0]];
                if (op == ':') return [...ret, m[1] / m[0]];
                return [...ret, 0];
            },[]);
            // 丸め誤差対策
            return Math.abs(mresults.pop() - target) < 1e-8;
        });
        if (!op) return;
        return dump_result(matches.map((m,i) => ({m:m, op:op[i]})));
    };

    const dump_result = (matches) => {
        let eqs = matches.reduce((ret, e) =>{
            let m = e.m.map(p => p[0] == "M" ? ret[parseInt(p.slice(1))] : p);
            let op = e.op;
            if (op == ":") return [...ret, m[1] + "/" + m[0]];
            if (op == "_") return [...ret, "(" + m[1] + "-" + m[0] + ")"];
            if (op == "*" || op == "/") return [...ret, m[0] + op + m[1]];
            return [...ret, "(" + m[0] + op + m[1] + ")"];
        },[]);
        return omitParentheses(eqs.pop()) + "=" + target;
    };
    generateTournament(value)
    return found;
};

const main = () => {
    const usage = () => {
        const message =
              `[Usage]\n Arguments need more than 2 values.\n The last value will be calculated using the other ones.\n`
              + `[Example]\n ${process.argv[1].split("/").pop()} 1 2 3 4 \n 3+2-1=4             # (As an example result)`;
        console.log(message);
    };
    try {
        // 使う数字
        let value = process.argv.slice(2).map(v => parseInt(v));
        // 得る答え
        let target = value.pop();
        if (!value.length) return usage();
        console.log(find_operation_v1(value, target));
        console.log(find_operation_v2(value, target));
    } catch(e) {
        if (e.message.indexOf("process is not defined") != -1)
            return console.log("this program is working from html")
        console.error(e);
    }
};

main();
