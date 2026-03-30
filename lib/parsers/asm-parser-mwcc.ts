import { isAscii } from "buffer";

import { ParsedAsmResult, ParsedAsmResultLine } from "../../types/asmresult/asmresult.interfaces.js";
import { ParseFiltersAndOutputOptions } from "../../types/features/filters.interfaces.js";
import { IAsmParser } from "./asm-parser.interfaces.js";
import * as utils from '../utils.js';

type DataSymbol = {
    name: string;
    startAddress: number;
    bytes: Buffer;
};

function isZeroTerminatedString(symbol:Buffer): string|undefined {
    const first0 = symbol.indexOf(0);
    if(first0 === -1 || first0 === 0) return undefined;
    if(isAscii(symbol.subarray(0,first0)) && symbol.subarray(first0).every(v => v == 0)) {
        return symbol.subarray(0,first0).toString('ascii');
    }
    return undefined;
}

export class AsmParserMwcc implements IAsmParser {
    process(asm: string, filters: ParseFiltersAndOutputOptions): ParsedAsmResult {
        return {asm:[{text:asm}]};
        let sections = this.get_sections(asm);
        
        let lines:ParsedAsmResultLine[] = []
        let labels:Record<string,number> = {}
        
        lines.push({text:"Section: .data"});
        this.parse_data(sections.get('.data')!).forEach((s) => {
            labels[s.name] = lines.length;
            lines.push({text:`${s.name}:`});
            const stringVal = isZeroTerminatedString(s.bytes);
            if(stringVal !== undefined) {
                lines.push({text:`\t.asciiz '${stringVal}'`});
            }
            else {
                for(let offset = 0; offset < s.bytes.length; offset += 4) {
                    lines.push({text:`\t.word 0x${s.bytes.toString('hex',offset,offset+4)}`});
                }
            }
        });
        sections.delete(".data");

        return {
            asm:lines.concat(sections.entries().flatMap((s) => [{text:"section: "+s[0]},{text:s[1].join('\n')}]).toArray()),
            labelDefinitions:labels
        };
    }

    get_sections(asm: string): Map<string,string[]> {
        return new Map(asm.split('==>').splice(1)
                .map((s) => utils.splitLines(s))
                .filter(s => !s[0].endsWith("Section Header"))
                .map((s)=>[s[0].trim(),s.slice(1)])
                );
    }

    parse_data(section: string[]): DataSymbol[] {
        let index = 0;
        let dataline = /^(?<address>[0-9A-F]{8}): +(?<values>(?:[0-9A-F]{8} +)+)'(?<stringcontent>.*)'$/;
        let wordMatch = /[0-9A-F]{8}/g;
        let dataSymbols:DataSymbol[] = [];
        while(index < section.length) {
            if(section[index].at(-1) != ':') {
                break;
            }
            const name = section[index].slice(0,-1);
            let startAddress = -1;
            const words:string[] = []
            index++;
            var match:RegExpExecArray|null;
            while(index < section.length && (match = dataline.exec(section[index]))) {
                index++;
                if(startAddress == -1) {
                    startAddress = parseInt(match.groups!.address,16);
                }
                match.groups!.values.matchAll(wordMatch).forEach(m => words.push(m[0]));
            }

            dataSymbols.push({
                name:name,
                startAddress:startAddress,
                bytes:Buffer.from(words.join(''),'hex')
            });
        }
        
        return dataSymbols;

    }
}