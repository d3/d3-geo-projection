import {createReadStream} from "node:fs";
import {createInterface} from "node:readline";

export default function(file, newlineDelimited, callback) {
  var index = -1,
      input = file === "-" ? process.stdin : createReadStream(file);

  function readObject() {
    return new Promise(function(resolve, reject) {
      var data = [];
      input
          .on("data", function(d) { data.push(d); })
          .on("end", function() { resolve(JSON.parse(Buffer.concat(data))); })
          .on("error", reject);
    });
  }

  async function readNewlineDelimitedObjects() {
    for await (var line of createInterface({input, output: null})) {
      await callbackObject(JSON.parse(line));
    }
  }

  function callbackObject(object) {
    return callback(object, ++index);
  }

  return newlineDelimited
      ? readNewlineDelimitedObjects()
      : readObject().then(callbackObject);
}
