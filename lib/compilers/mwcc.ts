import { PreliminaryCompilerInfo } from "../../types/compiler.interfaces.js";
import { BaseCompiler } from "../base-compiler.js";
import { CompilationEnvironment } from "../compilation-env.js";
import { AsmParserMwcc } from "../parsers/asm-parser-mwcc.js";

export class MWCCCompiler extends BaseCompiler {
    static get key() {
        return 'mwcc';
    }

    constructor(compilerInfo: PreliminaryCompilerInfo, env: CompilationEnvironment) {
            super(compilerInfo, env);

            this.asm = new AsmParserMwcc();
    }
}